import{V as w,v as O,w as z,D as Y,t as $,x as ee,l as ie}from"./three-jiqaMYv2.js";const b=new O;class A{constructor(e){e=e||{},this.zNear=e.webGL===!0?-1:0,this.vertices={near:[new w,new w,new w,new w],far:[new w,new w,new w,new w]},e.projectionMatrix!==void 0&&this.setFromProjectionMatrix(e.projectionMatrix,e.maxFar||1e4)}setFromProjectionMatrix(e,t){const i=this.zNear,a=e.elements[11]===0;return b.copy(e).invert(),this.vertices.near[0].set(1,1,i),this.vertices.near[1].set(1,-1,i),this.vertices.near[2].set(-1,-1,i),this.vertices.near[3].set(-1,1,i),this.vertices.near.forEach(function(o){o.applyMatrix4(b)}),this.vertices.far[0].set(1,1,1),this.vertices.far[1].set(1,-1,1),this.vertices.far[2].set(-1,-1,1),this.vertices.far[3].set(-1,1,1),this.vertices.far.forEach(function(o){o.applyMatrix4(b);const r=Math.abs(o.z);a?o.z*=Math.min(t/r,1):o.multiplyScalar(Math.min(t/r,1))}),this.vertices}split(e,t){for(;e.length>t.length;)t.push(new A);t.length=e.length;for(let i=0;i<e.length;i++){const a=t[i];if(i===0)for(let o=0;o<4;o++)a.vertices.near[o].copy(this.vertices.near[o]);else for(let o=0;o<4;o++)a.vertices.near[o].lerpVectors(this.vertices.near[o],this.vertices.far[o],e[i-1]);if(i===e.length-1)for(let o=0;o<4;o++)a.vertices.far[o].copy(this.vertices.far[o]);else for(let o=0;o<4;o++)a.vertices.far[o].lerpVectors(this.vertices.near[o],this.vertices.far[o],e[i])}}toSpace(e,t){for(let i=0;i<4;i++)t.vertices.near[i].copy(this.vertices.near[i]).applyMatrix4(e),t.vertices.far[i].copy(this.vertices.far[i]).applyMatrix4(e)}}const Z={lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );

vec3 geometryClearcoatNormal = vec3( 0.0 );

#ifdef USE_CLEARCOAT

	geometryClearcoatNormal = clearcoatNormal;

#endif

#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		// Iridescence F0 approximation
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif

IncidentLight directLight;

#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )

	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {

		pointLight = pointLights[ i ];

		getPointLightInfo( pointLight, geometryPosition, directLight );

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )

	SpotLight spotLight;
 	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;

	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {

		spotLight = spotLights[ i ];

		getSpotLightInfo( spotLight, geometryPosition, directLight );

  		// spot lights are ordered [shadows with maps, shadows without maps, maps without shadows, none]
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;

		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct ) && defined( USE_CSM ) && defined( CSM_CASCADES )

	DirectionalLight directionalLight;
	float linearDepth = (vViewPosition.z) / (shadowFar - cameraNear);
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif

	#if defined( USE_SHADOWMAP ) && defined( CSM_FADE )
		vec2 cascade;
		float cascadeCenter;
		float closestEdge;
		float margin;
		float csmx;
		float csmy;

		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

			directionalLight = directionalLights[ i ];
			getDirectionalLightInfo( directionalLight, directLight );

			#if ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
				// NOTE: Depth gets larger away from the camera.
				// cascade.x is closer, cascade.y is further
				cascade = CSM_cascades[ i ];
				cascadeCenter = ( cascade.x + cascade.y ) / 2.0;
				closestEdge = linearDepth < cascadeCenter ? cascade.x : cascade.y;
				margin = 0.25 * pow( closestEdge, 2.0 );
				csmx = cascade.x - margin / 2.0;
				csmy = cascade.y + margin / 2.0;
				if( linearDepth >= csmx && ( linearDepth < csmy || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 ) ) {

					float dist = min( linearDepth - csmx, csmy - linearDepth );
					float ratio = clamp( dist / margin, 0.0, 1.0 );

					vec3 prevColor = directLight.color;
					directionalLightShadow = directionalLightShadows[ i ];
					directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;

					bool shouldFadeLastCascade = UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 && linearDepth > cascadeCenter;
					directLight.color = mix( prevColor, directLight.color, shouldFadeLastCascade ? ratio : 1.0 );

					ReflectedLight prevLight = reflectedLight;
					RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

					bool shouldBlend = UNROLLED_LOOP_INDEX != CSM_CASCADES - 1 || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 && linearDepth < cascadeCenter;
					float blendRatio = shouldBlend ? ratio : 1.0;

					reflectedLight.directDiffuse = mix( prevLight.directDiffuse, reflectedLight.directDiffuse, blendRatio );
					reflectedLight.directSpecular = mix( prevLight.directSpecular, reflectedLight.directSpecular, blendRatio );
					reflectedLight.indirectDiffuse = mix( prevLight.indirectDiffuse, reflectedLight.indirectDiffuse, blendRatio );
					reflectedLight.indirectSpecular = mix( prevLight.indirectSpecular, reflectedLight.indirectSpecular, blendRatio );

				}
			#endif

		}
		#pragma unroll_loop_end
	#elif defined (USE_SHADOWMAP)

		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

			directionalLight = directionalLights[ i ];
			getDirectionalLightInfo( directionalLight, directLight );

			#if ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )

				directionalLightShadow = directionalLightShadows[ i ];
				if(linearDepth >= CSM_cascades[UNROLLED_LOOP_INDEX].x && linearDepth < CSM_cascades[UNROLLED_LOOP_INDEX].y) directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;

				if(linearDepth >= CSM_cascades[UNROLLED_LOOP_INDEX].x && (linearDepth < CSM_cascades[UNROLLED_LOOP_INDEX].y || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1)) RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

			#endif

		}
		#pragma unroll_loop_end

	#elif ( NUM_DIR_LIGHT_SHADOWS > 0 )
		// note: no loop here - all CSM lights are in fact one light only
		getDirectionalLightInfo( directionalLights[0], directLight );
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	#endif

	#if ( NUM_DIR_LIGHTS > NUM_DIR_LIGHT_SHADOWS)
		// compute the lights not casting shadows (if any)

		#pragma unroll_loop_start
		for ( int i = NUM_DIR_LIGHT_SHADOWS; i < NUM_DIR_LIGHTS; i ++ ) {

			directionalLight = directionalLights[ i ];

			getDirectionalLightInfo( directionalLight, directLight );

			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

		}
		#pragma unroll_loop_end

	#endif

#endif


#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct ) && !defined( USE_CSM ) && !defined( CSM_CASCADES )

	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

		directionalLight = directionalLights[ i ];

		getDirectionalLightInfo( directionalLight, directLight );

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )

	RectAreaLight rectAreaLight;

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {

		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if defined( RE_IndirectDiffuse )

	vec3 iblIrradiance = vec3( 0.0 );

	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );

	#if defined( USE_LIGHT_PROBES )

		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );

	#endif

	#if ( NUM_HEMI_LIGHTS > 0 )

		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {

			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );

		}
		#pragma unroll_loop_end

	#endif

#endif

#if defined( RE_IndirectSpecular )

	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );

#endif
`,lights_pars_begin:`
#if defined( USE_CSM ) && defined( CSM_CASCADES )
uniform vec2 CSM_cascades[CSM_CASCADES];
uniform float cameraNear;
uniform float shadowFar;
#endif
	`+z.lights_pars_begin},q=new O,T=new A({webGL:!0}),E=new w,N=new ee,R=[],H=[],U=new O,J=new O,te=new w(0,1,0);class oe{constructor(e){this.camera=e.camera,this.parent=e.parent,this.cascades=e.cascades||3,this.maxFar=e.maxFar||1e5,this.mode=e.mode||"practical",this.shadowMapSize=e.shadowMapSize||2048,this.shadowBias=e.shadowBias||1e-6,this.lightDirection=e.lightDirection||new w(1,-1,1).normalize(),this.lightIntensity=e.lightIntensity||3,this.lightNear=e.lightNear||1,this.lightFar=e.lightFar||2e3,this.lightMargin=e.lightMargin||200,this.customSplitsCallback=e.customSplitsCallback,this.fade=!1,this.mainFrustum=new A({webGL:!0}),this.frustums=[],this.breaks=[],this.lights=[],this.shaders=new Map,this.createLights(),this.updateFrustums(),this.injectInclude()}createLights(){for(let e=0;e<this.cascades;e++){const t=new Y(16777215,this.lightIntensity);t.castShadow=!0,t.shadow.mapSize.width=this.shadowMapSize,t.shadow.mapSize.height=this.shadowMapSize,t.shadow.camera.near=this.lightNear,t.shadow.camera.far=this.lightFar,t.shadow.bias=this.shadowBias,this.parent.add(t),this.parent.add(t.target),this.lights.push(t)}}initCascades(){const e=this.camera;e.updateProjectionMatrix(),this.mainFrustum.setFromProjectionMatrix(e.projectionMatrix,this.maxFar),this.mainFrustum.split(this.breaks,this.frustums)}updateShadowBounds(){const e=this.frustums;for(let t=0;t<e.length;t++){const a=this.lights[t].shadow.camera,o=this.frustums[t],r=o.vertices.near,f=o.vertices.far,g=f[0];let m;g.distanceTo(f[2])>g.distanceTo(r[2])?m=f[2]:m=r[2];let c=g.distanceTo(m);if(this.fade){const S=this.camera,v=Math.max(S.far,this.maxFar),D=o.vertices.far[0].z/(v-S.near),h=.25*Math.pow(D,2)*(v-S.near);c+=h}a.left=-c/2,a.right=c/2,a.top=c/2,a.bottom=-c/2,a.updateProjectionMatrix()}}getBreaks(){const e=this.camera,t=Math.min(e.far,this.maxFar);switch(this.breaks.length=0,this.mode){case"uniform":i(this.cascades,e.near,t,this.breaks);break;case"logarithmic":a(this.cascades,e.near,t,this.breaks);break;case"practical":o(this.cascades,e.near,t,.5,this.breaks);break;case"custom":this.customSplitsCallback===void 0&&console.error("CSM: Custom split scheme callback not defined."),this.customSplitsCallback(this.cascades,e.near,t,this.breaks);break}function i(r,f,g,m){for(let c=1;c<r;c++)m.push((f+(g-f)*c/r)/g);m.push(1)}function a(r,f,g,m){for(let c=1;c<r;c++)m.push(f*(g/f)**(c/r)/g);m.push(1)}function o(r,f,g,m,c){R.length=0,H.length=0,a(r,f,g,H),i(r,f,g,R);for(let S=1;S<r;S++)c.push($.lerp(R[S-1],H[S-1],m));c.push(1)}}update(){const e=this.camera,t=this.frustums;U.lookAt(new w,this.lightDirection,te),J.copy(U).invert();for(let i=0;i<t.length;i++){const a=this.lights[i],o=a.shadow.camera,r=(o.right-o.left)/this.shadowMapSize,f=(o.top-o.bottom)/this.shadowMapSize;q.multiplyMatrices(J,e.matrixWorld),t[i].toSpace(q,T);const g=T.vertices.near,m=T.vertices.far;N.makeEmpty();for(let c=0;c<4;c++)N.expandByPoint(g[c]),N.expandByPoint(m[c]);N.getCenter(E),E.z=N.max.z+this.lightMargin,E.x=Math.floor(E.x/r)*r,E.y=Math.floor(E.y/f)*f,E.applyMatrix4(U),a.position.copy(E),a.target.position.copy(E),a.target.position.x+=this.lightDirection.x,a.target.position.y+=this.lightDirection.y,a.target.position.z+=this.lightDirection.z}}injectInclude(){z.lights_fragment_begin=Z.lights_fragment_begin,z.lights_pars_begin=Z.lights_pars_begin}setupMaterial(e){e.defines=e.defines||{},e.defines.USE_CSM=1,e.defines.CSM_CASCADES=this.cascades,this.fade&&(e.defines.CSM_FADE="");const t=[],i=this,a=this.shaders;e.onBeforeCompile=function(o){const r=Math.min(i.camera.far,i.maxFar);i.getExtendedBreaks(t),o.uniforms.CSM_cascades={value:t},o.uniforms.cameraNear={value:i.camera.near},o.uniforms.shadowFar={value:r},a.set(e,o)},a.set(e,null)}updateUniforms(){const e=Math.min(this.camera.far,this.maxFar);this.shaders.forEach(function(i,a){if(i!==null){const o=i.uniforms;this.getExtendedBreaks(o.CSM_cascades.value),o.cameraNear.value=this.camera.near,o.shadowFar.value=e}!this.fade&&"CSM_FADE"in a.defines?(delete a.defines.CSM_FADE,a.needsUpdate=!0):this.fade&&!("CSM_FADE"in a.defines)&&(a.defines.CSM_FADE="",a.needsUpdate=!0)},this)}getExtendedBreaks(e){for(;e.length<this.breaks.length;)e.push(new ie);e.length=this.breaks.length;for(let t=0;t<this.cascades;t++){const i=this.breaks[t],a=this.breaks[t-1]||0;e[t].x=a,e[t].y=i}}updateFrustums(){this.getBreaks(),this.initCascades(),this.updateShadowBounds(),this.updateUniforms()}remove(){for(let e=0;e<this.lights.length;e++)this.parent.remove(this.lights[e].target),this.parent.remove(this.lights[e])}dispose(){const e=this.shaders;e.forEach(function(t,i){delete i.onBeforeCompile,delete i.defines.USE_CSM,delete i.defines.CSM_CASCADES,delete i.defines.CSM_FADE,t!==null&&(delete t.uniforms.CSM_cascades,delete t.uniforms.cameraNear,delete t.uniforms.shadowFar),i.needsUpdate=!0}),e.clear()}}function ae(p,{ring:e=22e3,edge:t=26e3}={}){const{THREE:i,hole:a}=p,o=a.green,r=new i.BufferGeometry;r.setAttribute("position",new i.BufferAttribute(new Float32Array([-.007,0,0,.007,0,0,0,1,0]),3)),r.setAttribute("normal",new i.BufferAttribute(new Float32Array([0,0,1,0,0,1,0,0,1]),3));const f=new i.MeshLambertMaterial({color:"#5CB53E",emissive:"#1f4a18",side:i.DoubleSide}),g={value:0},m={value:new i.Vector2(a.wind.x,a.wind.z)},c={value:new i.Vector3};f.onBeforeCompile=s=>{s.uniforms.uTime=g,s.uniforms.uWind=m,s.uniforms.uBall=c,s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
uniform float uTime; uniform vec2 uWind; uniform vec3 uBall; varying float vTipG;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vTipG = position.y;
vec4 wp0 = instanceMatrix * vec4(0.,0.,0.,1.);
float camD = distance(wp0.xyz, cameraPosition);
transformed.y *= 1. - smoothstep(18., 44., camD);
vec2 dB = wp0.xz - uBall.xz; float part = 1. - smoothstep(.015, .09, length(dB));
transformed.xz += normalize(dB + 1e-5) * part * .04 * position.y; transformed.y *= 1. - .5 * part;
float gust = .6 + .4 * sin(uTime * .7 + wp0.x * .05 + wp0.z * .04);
float sway = sin(uTime * 2.2 + wp0.x * .7 + wp0.z * .5) * (.25 + length(uWind) * .12) * gust;
transformed.x += position.y * (uWind.x * .08 * gust + sway * .3);
transformed.z += position.y * (uWind.y * .08 * gust + sway * .2);`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
varying float vTipG;`).replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.rgb *= mix(.68, 1.04, vTipG);`)};const S=e+t,v=new i.InstancedMesh(r,f,S),D=new i.Object3D,h=(s,n)=>{const u=Math.sin(s*12.9898+n*78.233)*43758.5453;return u-Math.floor(u)};let _=0;const x=(s,n,u,l)=>{const C=u==="rough"?.07+h(l,3)*.06:.025+h(l,3)*.015;D.position.set(s,p.viewHeight(s,n),n),D.rotation.set(0,h(l,4)*Math.PI,(h(l,5)-.5)*.4),D.scale.set(1,C,1),D.updateMatrix(),v.setMatrixAt(_++,D.matrix)};for(let s=0;_<e&&s<e*4;s++){const n=h(s,1)*Math.PI*2,u=1+h(s,2)*.55,l=o.x+Math.cos(n)*o.rx*u,C=o.z+Math.sin(n)*o.rz*u,y=a.surface(l,C);y==="green"||y==="water"||y==="sand"||x(l,C,y,s)}const M=a.route,I=a.fairwaySigned;if(M&&M.length>=2&&I){const s=[];let n=0;for(let l=0;l+1<M.length;l++){const C=M[l+1].x-M[l].x,y=M[l+1].z-M[l].z,L=Math.hypot(C,y);s.push({a:M[l],dx:C/L,dz:y/L,L,s0:n}),n+=L}const u=_+t;for(let l=0;_<u&&l<t*3;l++){const C=h(l,11)*n,y=h(l,12)<.5?-1:1,L=s.find(j=>C<=j.s0+j.L)||s[s.length-1],G=C-L.s0,F=L.a.x+L.dx*G,W=L.a.z+L.dz*G,K=-L.dz*y,Q=L.dx*y,B=I(F,W);if(!(B>2))continue;const k=B+(h(l,13)-.4)*3.2*(1+h(l,14)),V=F+K*k,X=W+Q*k,P=a.surface(V,X);P!=="fairway"&&P!=="rough"||x(V,X,P,l+7919)}}return v.count=_,v.frustumCulled=!1,{im:v,tick:(s,n)=>{g.value=n,c.value.copy(p.ballPosRef())}}}let d=null;async function se(p){const{THREE:e,renderer:t,scene:i,terrain:a,skyDome:o,sun:r,hemi:f,cam:g}=p;d={terrainMat:a.material,hemi:f.intensity,sunI:r.intensity,sunCast:r.castShadow};const m=new e.PMREMGenerator(t),c=new e.Scene,S=new e.Mesh(o.geometry,o.material);c.add(S);const v=m.fromScene(c,0,.1,2e3);d.rt=v,m.dispose();const D={value:0},h=new e.MeshStandardMaterial({vertexColors:!0,roughness:.92,metalness:0,envMapIntensity:.18});h.onBeforeCompile=n=>{n.uniforms.uTime=D,n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
attribute float lie; attribute float fwDist; varying float vLie; varying float vFw; varying vec3 vW;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vLie = lie; vFw = fwDist; vW = (modelMatrix * vec4(position,1.)).xyz;`),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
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
  vec3 fwCol = vec3(.455, .784, .263), rgCol = vec3(.184, .478, .173);   // = PAL fairway / rough (sRGB components)
  vec3 soft = mix(rgCol, fwCol, w);
  float shade = dot(diffuseColor.rgb, vec3(.3, .5, .2)) / max(dot(soft, vec3(.3, .5, .2)), .04);
  float nearEdge = 1. - smoothstep(.5, 1.5, abs(vFw));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, soft * shade, .5), mown * nearEdge);
  // grade: a touch more saturation so ACES doesn't wash the turf (green stays the most saturated)
  { float l = dot(diffuseColor.rgb, vec3(.299, .587, .114)); diffuseColor.rgb = max(mix(vec3(l), diffuseColor.rgb, 1.22), 0.); }
}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * (step(2.5, vLie) * step(vLie, 3.5)) * .06;  // the green reads first`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor = vLie > 4.5 ? .1 : (vLie > 3.5 ? .97 : (vLie > 2.5 ? .82 : (vLie > 1.5 ? .78 : (vLie > .5 ? .82 : .95))));`)},i.environment=v.texture;const _=new oe({maxFar:260,cascades:3,mode:"practical",parent:i,shadowMapSize:p.lowMem?1024:2048,lightDirection:p.sunDir.clone().negate(),camera:g,lightIntensity:r.intensity,lightMargin:80,lightFar:700});_.fade=!0;for(const n of _.lights)n.color.copy(r.color),n.shadow.bias=-2e-4,n.shadow.normalBias=.04;const x=h.onBeforeCompile;_.setupMaterial(h);const M=h.onBeforeCompile;h.onBeforeCompile=(n,u)=>{M.call(h,n,u),x(n,u)},r.castShadow=!1,r.intensity=0,d.csm=_;const I=ae(p);d.gr=I;const s=new e.Scene;s.add(new e.Mesh(a.geometry,h),I.im),s.children[0].receiveShadow=!0,await t.compileAsync(s,g,i),s.remove(I.im),i.add(I.im),a.material=h,f.intensity=d.hemi*.72,d.exposure=t.toneMappingExposure,t.toneMappingExposure=.7,h.needsUpdate=!0,d.tick=(n,u)=>{D.value=u,_.update(),I.tick(n,u)},d.resize=()=>_.updateFrustums(),p.resizers.add(d.resize),p.updaters.add(d.tick)}function ne(p){if(!d)return;const{scene:e,terrain:t,sun:i,hemi:a,renderer:o}=p;t.material.dispose(),t.material=d.terrainMat,e.environment=null,d.rt.dispose(),d.csm.remove(),d.csm.dispose(),e.remove(d.gr.im),d.gr.im.geometry.dispose(),d.gr.im.material.dispose(),i.intensity=d.sunI,i.castShadow=d.sunCast,a.intensity=d.hemi,o.toneMappingExposure=d.exposure,p.updaters.delete(d.tick),p.resizers.delete(d.resize),d=null}export{se as apply,ne as remove};
