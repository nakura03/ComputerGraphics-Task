#version 300 es
precision mediump float;

out vec4 FragColor;

uniform float ambientStrength, specularStrength, diffuseStrength,shininess;

in vec3 Normal;//法向量
in vec3 FragPos;//相机观察的片元位置
in vec2 TexCoord;//纹理坐标
in vec4 FragPosLightSpace;//光源观察的片元位置

uniform vec3 viewPos;//相机位置
uniform vec4 u_lightPosition; //光源位置	
uniform vec3 lightColor;//入射光颜色

uniform sampler2D diffuseTexture;
uniform sampler2D depthTexture;
uniform samplerCube cubeSampler;//盒子纹理采样器
uniform float u_alpha;//透明度


float shadowCalculation(vec4 fragPosLightSpace, vec3 normal, vec3 lightDir)
{
    float shadow=0.0;
    /*TODO3: 添加阴影计算，返回1表示是阴影，返回0表示非阴影*/
    vec3 projCoords = fragPosLightSpace.xyz / fragPosLightSpace.w;
    projCoords = projCoords * 0.5 + 0.5;
    
    if(projCoords.z > 1.0 || projCoords.z < 0.0) {
        return 0.0;
    }
    
    float currentDepth = projCoords.z;
    
    float NdotL = max(dot(normal, lightDir), 0.0);
    float baseBias = 0.003 * (1.0 - NdotL);
    
    float depthScale = 1.0 - currentDepth;
    float adaptiveBias = baseBias * depthScale * depthScale;
    
    float maxBias = 0.003 * depthScale;
    float bias = clamp(adaptiveBias, 0.0001, maxBias);
    
    vec2 centerCoord = clamp(projCoords.xy, 0.0, 1.0);
    float centerDepth = texture(depthTexture, centerCoord).r;
    float depthDiff = currentDepth - bias - centerDepth;
    
    if(depthDiff < 0.002) {
        return 0.0;
    }
    
    float texelSize = 1.0 / 1024.0;
    float shadowSum = 0.0;
    
    for(int x = -2; x <= 2; x++) {
        for(int y = -2; y <= 2; y++) {
            vec2 offset = vec2(float(x), float(y)) * texelSize;
            vec2 sampleCoord = clamp(projCoords.xy + offset, 0.0, 1.0);
            float closestDepth = texture(depthTexture, sampleCoord).r;
            if(currentDepth - bias > closestDepth) {
                shadowSum += 1.0;
            }
        }
    }
    
    shadow = shadowSum / 25.0;
    
    if(shadow < 0.5) {
        shadow = 0.0;
    }
    
    return shadow;
   
}       

void main()
{
    
    //采样纹理颜色
    vec3 TextureColor = texture(diffuseTexture, TexCoord).xyz;

    //计算光照颜色
 	vec3 norm = normalize(Normal);
	vec3 lightDir;
	if(u_lightPosition.w==1.0) 
        lightDir = normalize(u_lightPosition.xyz - FragPos);
	else lightDir = normalize(u_lightPosition.xyz);
	vec3 viewDir = normalize(viewPos - FragPos);
	vec3 halfDir = normalize(viewDir + lightDir);


    /*TODO2:根据phong shading方法计算ambient,diffuse,specular*/
    vec3  ambient,diffuse,specular;
    float ambientValue = max(ambientStrength, 0.3);
    ambient = ambientValue * lightColor;
    diffuse = diffuseStrength * lightColor * max(dot(norm, lightDir), 0.0);
    specular = specularStrength * lightColor * pow(max(dot(norm, halfDir), 0.0), shininess);
  
  	vec3 lightReflectColor=(ambient +diffuse + specular);

    float shadow = shadowCalculation(FragPosLightSpace, norm, lightDir);
	
    vec3 resultColor = (ambient + (1.0 - shadow) * (diffuse + specular)) * TextureColor;
    
    float alpha = u_alpha;
    FragColor = vec4(resultColor, alpha);
}


