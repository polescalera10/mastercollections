/* Profundidad de campo por recolección en espiral, en HDR y antes del mapeo de tonos */
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export class FocusPass extends Pass {
  constructor(camera, depth, taps) {
    super();
    this.camera = camera; this.depth = depth;
    this.material = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, defines: { TAPS: taps },
      uniforms: { c: { value: null }, z: { value: null }, near: { value: 1 }, far: { value: 1 }, focus: { value: 12 }, ap: { value: 0 }, px: { value: new THREE.Vector2() }, maxR: { value: 16 } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D c,z;uniform float near,far,focus,ap,maxR;uniform vec2 px;
        float dist(vec2 p){float d=texture2D(z,p).x;return near*far/(far-d*(far-near));}
        float coc(float d){return min(abs(1.-focus/d)*ap,1.)*maxR;}
        void main(){
          vec3 base=min(texture2D(c,u).rgb,vec3(5.));float d0=dist(u),s0=coc(d0);vec3 sum=base;float tot=1.;
          float a=0.;
          for(int i=1;i<=TAPS;i++){
            float r=sqrt(float(i)/float(TAPS))*maxR;a+=2.39996;
            vec2 p=u+vec2(cos(a),sin(a))*r*px;vec3 s=min(texture2D(c,p).rgb,vec3(5.));
            float d=dist(p),k=coc(d);if(d>d0)k=min(k,s0*1.6);
            sum+=mix(sum/tot,s,smoothstep(r-1.,r+1.,k));tot+=1.;
          }
          gl_FragColor=vec4(sum/tot,1.);
        }`,
    });
    this.quad = new FullScreenQuad(this.material);
  }
  setSize(w, h) { this.material.uniforms.px.value.set(1 / w, 1 / h); this.material.uniforms.maxR.value = h * 0.0125; }
  render(renderer, write, read) {
    const u = this.material.uniforms;
    u.c.value = read.texture; u.z.value = this.depth(); u.near.value = this.camera.near; u.far.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer);
  }
}
