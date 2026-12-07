let e=null;async function b(m){const{THREE:t,renderer:r,scene:l,terrain:n,water:s,skyDome:i,sun:o,hemi:f,cam:x}=m;e={terrainMat:n.material,waterMat:s.material,hemi:f.intensity,shadowType:r.shadowMap.type,mapSize:o.shadow.mapSize.x,ext:o.shadow.camera.right};const u=new t.PMREMGenerator(r),g=new t.Scene,w=new t.Mesh(i.geometry,i.material);g.add(w);const h=u.fromScene(g,0,.1,2e3);e.rt=h,u.dispose();const d={value:0},c=new t.MeshStandardMaterial({vertexColors:!0,roughness:.92,metalness:0,envMapIntensity:.35});c.onBeforeCompile=a=>{a.uniforms.uTime=d,a.vertexShader=a.vertexShader.replace("#include <common>",`#include <common>
attribute float lie; attribute float fwDist; varying float vLie; varying float vFw; varying vec3 vW;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vLie = lie; vFw = fwDist; vW = (modelMatrix * vec4(position,1.)).xyz;`),a.fragmentShader=a.fragmentShader.replace("#include <common>",`#include <common>
varying float vLie; varying float vFw; varying vec3 vW;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }`).replace("#include <color_fragment>",`#include <color_fragment>
{ float d = length(vW - cameraPosition);
  float fine = vnoise(vW.xz*7.) * .6 + vnoise(vW.xz*31.) * .4;           // blade grain
  float big = vnoise(vW.xz*.08);                                          // large patches
  float fade = 1. - smoothstep(25., 160., d);
  float isSand = step(3.5, vLie) * step(vLie, 4.5);
  float isGreen = step(2.5, vLie) * step(vLie, 3.5);
  float amp = mix(.16, .06, isGreen) * fade;
  diffuseColor.rgb *= 1. + (fine - .5) * amp + (big - .5) * .07;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.92 + 0.16*h21(floor(vW.xz*90.))), isSand * fade);
  float mown = 1. - step(1.5, vLie);
  float edgeN = (vnoise(vW.xz * 1.5) - .5) * .55 + (vnoise(vW.xz * 4.8) - .5) * .22;
  float w = smoothstep(-.75, .75, vFw + edgeN);
  vec3 fwCol = vec3(.373, .827, .553), rgCol = vec3(.224, .584, .439);
  vec3 soft = mix(rgCol, fwCol, w);
  float shade = dot(diffuseColor.rgb, vec3(.3, .5, .2)) / max(dot(soft, vec3(.3, .5, .2)), .04);
  float nearEdge = 1. - smoothstep(.5, 1.5, abs(vFw));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, soft * shade, .5), mown * nearEdge);
}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * (step(2.5, vLie) * step(vLie, 3.5)) * .06;  // the green reads first`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor = vLie > 4.5 ? .1 : (vLie > 3.5 ? .97 : (vLie > 2.5 ? .82 : (vLie > 1.5 ? .78 : (vLie > .5 ? .82 : .95))));`)};const p=new t.MeshStandardMaterial({color:"#39B6E8",roughness:.06,metalness:0,transparent:!0,opacity:.9,envMapIntensity:1.2});p.onBeforeCompile=a=>{a.uniforms.uTime=d,a.vertexShader=a.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vW2;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vW2 = (modelMatrix * vec4(position,1.)).xyz;`),a.fragmentShader=a.fragmentShader.replace("#include <common>",`#include <common>
uniform float uTime; varying vec3 vW2;`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
{ vec2 p = vW2.xz; float t = uTime;
  float near = 1. - smoothstep(15., 70., length(vW2 - cameraPosition));   // calm far water: no moire
  vec3 nb = vec3((sin(p.x*1.7+t*1.3)*.06 + sin(p.y*2.3-t*1.1)*.05) * near, 1., (cos(p.x*2.9-t*.9)*.05 + sin((p.x+p.y)*3.7+t*1.7)*.04) * near);
  normal = normalize((viewMatrix * vec4(normalize(nb), 0.)).xyz); }`)},l.environment=h.texture;const v=new t.Scene;v.add(new t.Mesh(n.geometry,c),new t.Mesh(s.geometry,p)),v.children[0].receiveShadow=!0,await r.compileAsync(v,x,l),n.material=c,s.material=p,f.intensity=e.hemi*.8,e.exposure=r.toneMappingExposure,r.toneMappingExposure=.95,o.shadow.mapSize.set(2048,2048),Object.assign(o.shadow.camera,{left:-24,right:24,top:24,bottom:-24}),o.shadow.camera.updateProjectionMatrix(),o.shadow.map?.dispose(),o.shadow.map=null,c.needsUpdate=!0,e.tick=(a,y)=>{d.value=y},m.updaters.add(e.tick)}function M(m){if(!e)return;const{THREE:t,renderer:r,scene:l,terrain:n,water:s,sun:i,hemi:o}=m;n.material.dispose(),s.material.dispose(),n.material=e.terrainMat,s.material=e.waterMat,l.environment=null,e.rt.dispose(),o.intensity=e.hemi,r.toneMappingExposure=e.exposure,r.shadowMap.type=e.shadowType,i.shadow.mapSize.set(e.mapSize,e.mapSize),Object.assign(i.shadow.camera,{left:-e.ext,right:e.ext,top:e.ext,bottom:-e.ext}),i.shadow.camera.updateProjectionMatrix(),i.shadow.map?.dispose(),i.shadow.map=null,m.updaters.delete(e.tick),e=null}export{b as apply,M as remove};
