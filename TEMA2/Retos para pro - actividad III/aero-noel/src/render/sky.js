import * as THREE from 'three';
import { COLORS } from '../config.js';
import { makeCanvas } from '../utils/textures.js';
import { addToScene } from './renderer.js';

/**
 * Crea el cielo, el sol, el entorno, la luna, las estrellas y los pájaros.
 *
 * @param {{
 *   scene: THREE.Scene,
 *   renderer: THREE.WebGLRenderer,
 *   glowTexture: THREE.CanvasTexture,
 * }} context
 * @returns {{
 *   buildCore: () => void,
 *   buildMoon: () => void,
 *   buildStars: (rnd: () => number) => void,
 *   buildBirds: (rnd: () => number) => void,
 *   updateEnvironment: (cameraPosition: THREE.Vector3, time: number) => void,
 *   updateBirds: (dt: number, time: number) => void,
 * }}
 */
export function createSky({ scene, renderer, glowTexture }) {
  let skyMaterial;
  let skyMesh;
  let sunSprite;
  let sunDirection;
  const birds = [];

  const buildCore = () => {
    skyMaterial = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        t: { value: 0 },
        sd: { value: new THREE.Vector3(110, 62, -20).normalize() },
      },
      vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 vP;uniform float t;uniform vec3 sd;
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*nz(p);p*=2.03;a*=.5;}return v;}
void main(){vec3 d=normalize(vP);float h=clamp(d.y,0.,1.);
vec3 hor=vec3(.80,.86,.96),mid=vec3(.46,.68,.93),top=vec3(.20,.42,.80);
vec3 c=mix(hor,mid,smoothstep(0.,.3,h));c=mix(c,top,smoothstep(.25,.95,h));
float s=max(dot(d,normalize(sd)),0.);
c+=vec3(1.,.62,.38)*pow(s,6.)*.5+vec3(1.,.85,.6)*pow(s,40.)*.45;
c+=vec3(1.,.96,.86)*smoothstep(.9993,.9997,s)*2.;
vec2 q=d.xz/(d.y+.28)*1.5+vec2(t*.012,0.);
float cl=smoothstep(.46,.86,fb(q))*smoothstep(.02,.18,d.y);
vec3 cc=mix(vec3(.96,.95,.97),vec3(1.,.78,.66),pow(s,3.));
c=mix(c,cc,cl*.8);
gl_FragColor=vec4(c,1.);}`,
    });

    skyMesh = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), skyMaterial);
    skyMesh.renderOrder = -1;
    skyMesh.frustumCulled = false;
    scene.add(skyMesh);

    sunDirection = new THREE.Vector3(110, 62, -20).normalize();
    sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture,
      color: COLORS.SUN_GLOW,
      fog: false,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }));
    sunSprite.scale.set(420, 420, 1);
    scene.add(sunSprite);

    try {
      const environmentCanvas = makeCanvas(256, 128, (ctx, width, height) => {
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#3f6fc0');
        gradient.addColorStop(0.45, '#cfe0f7');
        gradient.addColorStop(0.5, '#f4efe8');
        gradient.addColorStop(1, '#e8eef8');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        const radial = ctx.createRadialGradient(
          0.471 * width,
          0.339 * height,
          0,
          0.471 * width,
          0.339 * height,
          22,
        );
        radial.addColorStop(0, 'rgba(255,236,190,1)');
        radial.addColorStop(1, 'rgba(255,236,190,0)');
        ctx.fillStyle = radial;
        ctx.fillRect(0, 0, width, height);
      });
      const environmentTexture = new THREE.CanvasTexture(environmentCanvas);
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromEquirectangular(environmentTexture).texture;
      pmrem.dispose();
      environmentTexture.dispose();
    } catch (error) {
      // El escenario sigue funcionando sin entorno precalculado.
    }
  };

  const buildMoon = () => {
    const moonTexture = new THREE.CanvasTexture(makeCanvas(256, 256, (ctx, width) => {
      ctx.fillStyle = '#fff4d6';
      ctx.fillRect(0, 0, width, width);
      for (let i = 0; i < 40; i++) {
        const radius = 4 + Math.random() * 22;
        const cx = Math.random() * width;
        const cy = Math.random() * width;
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        gradient.addColorStop(0, 'rgba(170,160,130,.55)');
        gradient.addColorStop(0.8, 'rgba(200,190,160,.25)');
        gradient.addColorStop(1, 'rgba(255,244,214,0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, 7);
        ctx.fill();
      }
    }));

    addToScene(
      scene,
      new THREE.Mesh(
        new THREE.SphereGeometry(24, 32, 24),
        new THREE.MeshBasicMaterial({
          map: moonTexture,
          fog: false,
          toneMapped: false,
          transparent: true,
          opacity: 0.8,
        }),
      ),
      -220,
      190,
      -330,
    );

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture,
      color: COLORS.MOON_HALO,
      fog: false,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }));
    halo.scale.set(190, 190, 1);
    addToScene(scene, halo, -220, 190, -330);
  };

  const buildStars = (rnd) => {
    const positions = new Float32Array(2100);
    const colors = new Float32Array(2100);

    for (let i = 0; i < 700; i++) {
      const angle = rnd() * 2 * Math.PI;
      const elevation = rnd() * 1.3 + 0.1;
      positions.set([
        Math.cos(angle) * Math.cos(elevation) * 430,
        Math.sin(elevation) * 430,
        Math.sin(angle) * Math.cos(elevation) * 430,
      ], i * 3);

      const brightness = 0.55 + Math.random() * 0.45;
      const warmth = Math.random();
      colors.set([
        brightness * (0.85 + warmth * 0.15),
        brightness * (0.9 + warmth * 0.1),
        brightness * (1 - warmth * 0.15 + 0.15 * (1 - warmth)),
      ], i * 3);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const stars = new THREE.Points(geometry, new THREE.PointsMaterial({
      size: 1.9,
      fog: false,
      sizeAttenuation: false,
      vertexColors: true,
      toneMapped: false,
    }));
    stars.visible = false;
    scene.add(stars);
  };

  const buildBirds = (rnd) => {
    const material = new THREE.MeshBasicMaterial({ color: COLORS.BIRD_DARK, side: 2 });
    const triangle = () => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(new Float32Array([0, 0, 0.25, 0, 0, -0.25, 1, 0, -0.05]), 3),
      );
      return geometry;
    };

    for (let i = 0; i < 7; i++) {
      const group = new THREE.Group();
      const leftWing = new THREE.Group();
      const rightWing = new THREE.Group();
      const left = new THREE.Mesh(triangle(), material);
      const right = new THREE.Mesh(triangle(), material);
      right.scale.x = -1;
      leftWing.add(left);
      rightWing.add(right);
      group.add(leftWing, rightWing, new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), material));
      group.scale.setScalar(1.4);
      scene.add(group);

      birds.push({
        g: group,
        wl: leftWing,
        wr: rightWing,
        a: rnd() * 6.28,
        r: 55 + rnd() * 40,
        h: 22 + rnd() * 16,
        s: 0.1 + rnd() * 0.07,
        ph: rnd() * 6,
      });
    }
  };

  const updateEnvironment = (cameraPosition, time) => {
    skyMesh.position.copy(cameraPosition);
    sunSprite.position.copy(cameraPosition).addScaledVector(sunDirection, 500);
    skyMaterial.uniforms.t.value = time;
  };

  const updateBirds = (dt, time) => {
    for (const bird of birds) {
      bird.a += bird.s * dt;
      const flap = Math.sin(time * 9 + bird.ph) * 0.6;
      bird.wl.rotation.z = flap;
      bird.wr.rotation.z = -flap;
      bird.g.position.set(
        Math.cos(bird.a) * bird.r,
        bird.h + Math.sin(bird.a * 3) * 2,
        Math.sin(bird.a) * bird.r,
      );
      bird.g.rotation.y = Math.atan2(-Math.sin(bird.a), Math.cos(bird.a));
    }
  };

  return {
    buildCore,
    buildMoon,
    buildStars,
    buildBirds,
    updateEnvironment,
    updateBirds,
  };
}
