'use strict';
// Continuous projected drain below the playing surface. The channel, banks,
// launcher island and molten droplets share the court's depth buffer.
function createMoat({ T, scene, staticRoot, C, part, bevel, spin, finish, orb, shadow }) {
  const time = { value: 0 };
  const impacts = Array.from({ length: 6 }, () => new T.Vector2(-200, 1));
  const current = new T.ShaderMaterial({
    uniforms: { time, impacts: { value: impacts } },
    vertexShader: `
      uniform float time;
      uniform vec2 impacts[6];
      varying vec2 flow;
      varying vec3 point;
      varying float swell, contact;
      varying vec2 slope;
      void main(){
        vec2 p=position.xy;
        float t=time;
        vec2 s=p*vec2(.039,.067)+vec2(.52*t,.21*t);
        // Differentiate the rotating current before warping it. Interpolating
        // this slope keeps reflections smooth even on the fastest crest.
        vec2 dx=.039*vec2(1.-.51*sin(s.x*1.7-t*.39),-.82*sin(s.x-.18*t));
        vec2 dy=.067*vec2(.66*cos(s.y+.14*t),1.+.4125*cos(s.y*1.65+t*.35));
        s+=vec2(.66*sin(s.y+.14*t)+.3*cos(s.x*1.7-t*.39),
                .82*cos(s.x-.18*t)+.25*sin(s.y*1.65+t*.35));
        float h=sin(s.x)*cos(s.y)+.34*sin(2.13*s.x+1.43*s.y+t*.46);
        vec2 dh=vec2(cos(s.x)*cos(s.y),-sin(s.x)*sin(s.y))
              +.34*vec2(2.13,1.43)*cos(2.13*s.x+1.43*s.y+t*.46);
        slope=3.*vec2(dot(dx,dh),dot(dy,dh));
        float pulse=0.; contact=0.;
        for(int i=0;i<6;i++){
          float age=impacts[i].y;
          if(age>=1.) break;
          vec2 offset=p-vec2(impacts[i].x-180.,29.);
          float r=length(offset);
          float crest=r-29.*age;
          float wave=4.6*exp(-crest*crest*.055)*(1.-age);
          float hollow=exp(-r*r*.012)*(1.-age);
          contact=max(contact,hollow);
          pulse-=5.*hollow;
          slope+=.12*hollow*offset;
          pulse+=wave;
          slope-=.14*crest*wave*offset/max(r,.1);
        }
        float edge=1.-smoothstep(32.,43.,abs(p.y));
        swell=h*3.+pulse;
        flow=s;
        point=vec3(p,edge*swell);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
    fragmentShader: `
      varying vec2 flow;
      varying vec3 point;
      varying float swell, contact;
      varying vec2 slope;
      uniform float time;
      const vec3 L_SOFT = vec3(-0.494555, 0.413628, 0.764312);
      const vec3 L_GLEAM = vec3(0.140028, -0.340068, 0.930186);
      void main(){
        vec2 p=point.xy;
        vec3 n=normalize(vec3(-slope,1.));
        float soft=dot(n,L_SOFT);
        float gd=max(0.,dot(n,L_GLEAM));
        float gleam=gd>0.01?pow(gd,35.):0.;
        float deep=sin(flow.x+.42*sin(flow.y*2.1+time*.32))+
                   .82*cos(flow.y*1.43-.33*sin(flow.x*2.4-time*.7));
        float vein=abs(deep+.23*sin(2.*flow.x+flow.y*2.7+time*.2));
        float heat=.38+.11*swell+.15*soft+.22*cos(flow.y-flow.x)+.3*exp(-3.*vein);
        vec3 c=mix(vec3(.92,.168,.008),vec3(1.,.52,.005),smoothstep(-.18,.76,heat));
        c=mix(c,vec3(1.,.79,.034),smoothstep(.67,1.18,heat));
        c+=vec3(.05,.15,.06)*exp(-5.*vein)+vec3(.06,.13,.10)*gleam;
        // Light pools against the stone retaining walls and curves around the island.
        float bank=min(40.-abs(p.y),length(p+vec2(0.,48.))-52.);
        bank=min(bank,max(p.x+66.,p.y-11.));
        c=mix(c,vec3(1.,.92,.28),.89*exp(-max(bank,0.)*.25));
        c=mix(c,vec3(.49,.052,.018),smoothstep(.08,.78,contact)*.93);
        c+=vec3(.25,.56,.29)*smoothstep(.06,.19,contact)*(1.-smoothstep(.19,.34,contact));
        gl_FragColor=vec4(c,1.);
      }`,
  });
  part(scene, new T.PlaneGeometry(362, 86, 64, 18), current, 180, -568 / C, -10);
  const cream = finish(0xffdfaa, 0.28);
  const sand = finish(0xe7a467, 0.24);
  const cap = finish(0xffedc3, 0.31);
  const grass = new T.ShaderMaterial({
    vertexShader: `varying vec3 p;
      void main(){p = position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p;
      void main(){
        float d=length(p.xz);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        vec3 green=vec3(.50,.685,.017)*(.79+.35*grain);
        green*=.69+.31*smoothstep(35.,41.,d)-.28*smoothstep(43.,48.,d);
        gl_FragColor=vec4(green,1.);
      }`,
  });
  function arc(parent, material, profile) {
    const o = spin(parent, material, 180, -607 / C, 0, profile, 'z');
    // Angular segments divisible by 4. Leave the front open to the lawn.
    const sector = o.geometry.index.count / 4;
    o.geometry.setDrawRange(sector, 2 * sector);
  }
  const dest = staticRoot || scene;
  // Overlapping stone lip and recessed shadow line both follow the drain.
  bevel(dest, sand, 180, -539 / C, -4, 362, 6, 7, 1.2, 1);
  bevel(dest, cap, 180, -539.5 / C, 0, 362, 5, 2, 0.85, 1);
  bevel(dest, sand, 180, -606 / C, -6, 362, 9, 8, 1.4, 1);
  bevel(dest, cream, 180, -606 / C, -2, 362, 9, 4, 1.7, 1);
  bevel(dest, cap, 180, -604 / C, 0, 362, 3, 2, 0.75, 1);
  // Loading dock and the raised turntable. The polished ring is flush with
  // the near bank, and bevels back toward the grass around the trunnions.
  bevel(dest, sand, 51, -583 / C, -6, 127, 76, 12, 4, 1);
  bevel(dest, cream, 51, -583 / C, -1, 126, 75, 3, 1.45, 1);
  bevel(dest, cap, 51, -583 / C, 0.35, 119, 66, 1.5, 0.73, 1);
  arc(dest, sand, [
    [0, -16],
    [52, -16],
    [53, -13],
    [53, -3],
    [51, -1],
    [0, -1],
  ]);
  arc(dest, cream, [
    [46, -2],
    [54, -2],
    [54, 0],
    [52, 2],
    [48, 2],
    [46, 0],
  ]);
  arc(scene, grass, [
    [0, -1],
    [47, -1],
    [47, 0],
    [0, 0],
  ]);
  const amber = new T.ShaderMaterial({
    vertexShader: `varying vec3 n;
      void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 n;
      const vec3 L_AMBER = vec3(-0.344699, 0.506910, 0.790780);
      void main(){
        vec3 N=normalize(n);
        float gd=max(0.,dot(N,L_AMBER));
        float glint=gd>0.01?pow(gd,16.):0.;
        vec3 hot=vec3(1.,.63+.29*N.y,.055)+vec3(.1,.7,.9)*glint;
        gl_FragColor=vec4(hot,1.);
      }`,
  });
  const globules = [121, 235, 297, 314, 267, 104, 205, 58, 285, 251].map((x, i) => {
    const y = x < 230 ? 548 + (i % 3) * 2 : 552 + ((i * 17) % 44);
    return {
      x,
      y,
      body: orb(scene, amber, x, -y / C, -10, 1),
      foot: shadow(scene, x, -y / C, -5, 11, 7, 1, 0.14),
    };
  });
  const sparks = impacts.map(() => [-1, 1, 0].map(() => orb(scene, amber, 0, 0, 0, 1)));
  function update(tick) {
    const t = (time.value = reduced ? 0 : tick / 120);
    let j = 0;
    for (let i = fx.length - 1; i >= 0 && j < impacts.length; i--) {
      const e = fx[i];
      if (e.type !== 'drip' || reduced) continue;
      const age = (tick - e.t - 12) / 64;
      if (age >= 0 && age < 1) impacts[j++].set(px(e.d.x), age);
    }
    while (j < impacts.length) impacts[j++].set(-200, 1);
    sparks.forEach((drops, i) => {
      const hit = impacts[i];
      drops.forEach((body, k) => {
        const u = (hit.y - 0.045 * k) * 1.6;
        body.visible = u > 0 && u < 1;
        if (!body.visible) return;
        const r = (3.4 - 0.53 * k) * Math.min(1, u * 10, (1 - u) * 6);
        const x = hit.x + (k === 1 ? -1 : 1) * (4 + u * (k === 2 ? 7 : 19));
        body.position.set(x, -568 / C + 29 - (k - 1) * 7 * u, -10 + 4 * u * (1 - u) * (k === 1 ? 33 : 23));
        body.scale.set(r, r, r * (1.65 - 0.74 * u));
      });
    });
    globules.forEach(({ x, y, body, foot }, i) => {
      const phase = (t / (2.7 + 0.32 * (i % 4)) + 0.382 * i + 0.12) % 1;
      body.visible = foot.visible = phase < 0.32;
      if (!body.visible) return;
      const u = phase / 0.32;
      const hop = 4 * u * (1 - u);
      const r = (1.7 + 1.22 * (i % 3)) * Math.min(1, 10 * u, 10 * (1 - u));
      body.scale.set(r, r, r * (0.55 + 0.65 * hop));
      body.position.set(x + 6 * u, -y / C, -12 + hop * (i % 3 === 1 ? 14 : 5.2));
      foot.position.x = body.position.x + 1;
      foot.scale.set(3 * r, 1.8 * r, 1);
    });
  }
  return update;
}
