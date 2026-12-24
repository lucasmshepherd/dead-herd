import * as T from "three";
import { group } from "./forms";

// Integrate a turbulent jet in mouth space so it has depth from the floor,
// the side of the stage and the moving director camera.
export function fireBreath(head: T.Group) {
  const source = group(head, 0, -0.071, 0.101);
  source.name = "Seven fire";
  const age = { value: 0 };
  const box = new T.BoxGeometry(1.6, 1.6, 2.5).translate(0, 0, 1.25);
  const material = new T.ShaderMaterial({
    uniforms: { age },
    transparent: true,
    depthWrite: false,
    side: T.BackSide,
    premultipliedAlpha: true,
    vertexShader: `
      varying vec3 eye,back;
      void main(){
        eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        back=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 eye,back;
      uniform float age;
      float hash(vec3 p){
        p=fract(p*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float noise(vec3 p){
        vec3 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec3 d=vec3(1,0,0);
        return mix(mix(mix(hash(i),hash(i+d),f.x),
                       mix(hash(i+d.yxz),hash(i+d.xxy),f.x),f.y),
                   mix(mix(hash(i+d.yzx),hash(i+d.xyx),f.x),
                       mix(hash(i+d.yxx),hash(i+1.),f.x),f.y),f.z);
      }
      void main(){
        vec3 ray=normalize(back-eye);
        vec3 nearPlane=(vec3(0.,0.,1.25)-sign(ray)*vec3(.8,.8,1.25)-eye)/(ray+1e-7);
        float start=max(0.,max(nearPlane.x,max(nearPlane.y,nearPlane.z)));
        float ds=(length(back-eye)-start)/36.;
        float jitter=.5+.33*(hash(vec3(gl_FragCoord.xy,0.))-.5);
        vec4 sum=vec4(0.);
        for(int i=0;i<36;i++){
          vec3 p=eye+ray*(start+(float(i)+jitter)*ds);
          float z=p.z;
          float time=age-z*.19;
          if(time<=0.||time>=1.08)continue;
          float burst=smoothstep(0.,.13,time)*(1.-smoothstep(.74,1.08,time));
          float r=.017+z*(.17+.1*burst);
          p.xy-=z*vec2(.05*sin(15.*time),.04*cos(20.*time)+.046*z);
          if(length(p.xy)>r*1.25)continue;
          vec3 q=vec3(p.xy*5.,z*3.-age*8.);
          float n=noise(q)*.57+noise(q*2.31)*.29+noise(q*5.6)*.14;
          float heat=1.-length(p.xy)/r+(n-.5)*1.65-.72*pow(z/2.5,2.);
          float fade=1.-smoothstep(1.86,2.46,z);
          float density=smoothstep(.02,.48,heat)*burst*fade;
          vec3 color=mix(vec3(.97,.12,.005),vec3(1.,.75,.055),smoothstep(.05,.44,heat));
          color=mix(color,vec3(1.,.98,.77),smoothstep(.45,.84,heat));
          float glow=.034*exp(-3.*length(p.xy)/r)*burst*fade;
          float opacity=1.-exp(-ds*(density*5.+glow)/max(.12,r));
          sum.rgb+=(1.-sum.a)*opacity*color;
          sum.a+=(1.-sum.a)*opacity;
          if(sum.a>.99)break;
        }
        gl_FragColor=sum;
      }`,
  });
  const plume = new T.Mesh(box, material);
  plume.renderOrder = 2;
  const light = new T.PointLight(0xff7119, 0, 3.4);
  source.add(plume);
  // Keep the light count stable so the first burst doesn't force all
  // the lit materials on stage to recompile in the middle of the track.
  light.position.copy(source.position);
  light.position.z += 0.46;
  light.intensity = 0;
  head.add(light);
  source.visible = false;
  return (elapsed: number) => {
    const t = elapsed - 0.47;
    age.value = t;
    source.visible = t > 0 && t < 1.56;
    const breath =
      T.MathUtils.smoothstep(t, -0.12, 0.09) *
      (1 - T.MathUtils.smoothstep(t, 0.87, 1.13));
    light.intensity =
      breath * (1.23 + 0.2 * Math.sin(35 * t) + 0.18 * Math.cos(53 * t));
    return breath;
  };
}
