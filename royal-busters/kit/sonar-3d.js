// Sonar Recreate Kit · Offline 3D Rig Helper (wraps window.THREE from kit/vendor/three-kit.js)
// Offline classic script — exposes window.SonarThree (zero network, file:// safe).
(function (global) {
  "use strict";

  function requireThree() {
    const T = global.THREE;
    if (!T) throw new Error("Load kit/vendor/three-kit.js before kit/sonar-3d.js.");
    return T;
  }

  /**
   * Creates a mobile-calibrated Three.js WebGLRenderer, Scene, Camera (perspective or orthographic),
   * unified upper-left 3-point key/fill/rim light rig with soft shadows, resize helper, and raycaster.
   */
  function createRig(canvas, opts) {
    const T = requireThree();
    const o = opts || {};
    const renderer = new T.WebGLRenderer({
      canvas,
      antialias: o.antialias !== false,
      alpha: !!o.alpha,
      powerPreference: "high-performance",
      preserveDrawingBuffer: !!o.preserveDrawingBuffer,
    });
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = o.exposure ?? 1.08;
    renderer.shadowMap.enabled = o.shadows !== false;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    if (o.background != null && !o.alpha) scene.background = new T.Color(o.background);

    const isOrtho = o.camera === "orthographic";
    const frustum = o.frustum || 14;
    let width = canvas.clientWidth || 360;
    let height = canvas.clientHeight || 740;
    let aspect = width / Math.max(1, height);

    const camera = isOrtho
      ? new T.OrthographicCamera(-frustum * aspect * 0.5, frustum * aspect * 0.5, frustum * 0.5, -frustum * 0.5, o.near ?? 0.1, o.far ?? 200)
      : new T.PerspectiveCamera(o.fov ?? 42, aspect, o.near ?? 0.1, o.far ?? 250);

    const pos = o.cameraPos || [0, 14, 14];
    const look = o.lookAt || [0, 0, 0];
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(look[0], look[1], look[2]);

    // Unified upper-left key light + sky/ground hemisphere + subtle rim light
    const hemi = new T.HemisphereLight(o.skyColor ?? 0xfff6e8, o.groundColor ?? 0x3b4963, o.hemiIntensity ?? 0.85);
    scene.add(hemi);

    const key = new T.DirectionalLight(o.keyColor ?? 0xfff4df, o.keyIntensity ?? 1.35);
    const kp = o.keyPos || [-8, 18, 10];
    key.position.set(kp[0], kp[1], kp[2]);
    if (o.shadows !== false) {
      key.castShadow = true;
      const sz = o.shadowSize || 1024;
      key.shadow.mapSize.set(sz, sz);
      const ext = o.shadowExtent || 14;
      key.shadow.camera.left = -ext;
      key.shadow.camera.right = ext;
      key.shadow.camera.top = ext;
      key.shadow.camera.bottom = -ext;
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 60;
      key.shadow.bias = -0.0006;
    }
    scene.add(key);

    const rim = new T.DirectionalLight(o.rimColor ?? 0x9fd0ff, o.rimIntensity ?? 0.45);
    rim.position.set(10, 9, -12);
    scene.add(rim);

    const raycaster = new T.Raycaster();
    const ndc = new T.Vector2();
    const groundPlane = new T.Plane(new T.Vector3(0, 1, 0), -(o.groundY || 0));

    function resize(w, h) {
      const parent = canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : { width: global.innerWidth, height: global.innerHeight };
      width = Math.max(1, Math.round(w || rect.width || 360));
      height = Math.max(1, Math.round(h || rect.height || 740));
      aspect = width / height;
      const dpr = Math.min(global.devicePixelRatio || 1, o.maxDpr || 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      if (isOrtho) {
        camera.left = -frustum * aspect * 0.5;
        camera.right = frustum * aspect * 0.5;
        camera.top = frustum * 0.5;
        camera.bottom = -frustum * 0.5;
      } else {
        camera.aspect = aspect;
      }
      camera.updateProjectionMatrix();
      return { width, height, aspect, dpr };
    }

    function setPointer(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
    }

    function raycastObjects(clientX, clientY, targets, recursive) {
      setPointer(clientX, clientY);
      return raycaster.intersectObjects(targets, recursive !== false);
    }

    function raycastGround(clientX, clientY, targetVec) {
      setPointer(clientX, clientY);
      const out = targetVec || new T.Vector3();
      return raycaster.ray.intersectPlane(groundPlane, out);
    }

    function addShadowReceiver(size, opacity) {
      const geo = new T.PlaneGeometry(size || 40, size || 40);
      const mat = new T.ShadowMaterial({ opacity: opacity ?? 0.28 });
      const mesh = new T.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = (o.groundY || 0) + 0.002;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    }

    function parseGlbBase64(base64OrDataUri) {
      if (!T.GLTFLoader) throw new Error("GLTFLoader missing from three-kit.js");
      const loader = new T.GLTFLoader();
      const b64 = base64OrDataUri.includes(",") ? base64OrDataUri.split(",")[1] : base64OrDataUri;
      const bin = global.atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Promise((resolve, reject) => loader.parse(bytes.buffer, "", resolve, reject));
    }

    resize();
    return {
      THREE: T,
      renderer,
      scene,
      camera,
      lights: { hemi, key, rim },
      resize,
      render() {
        renderer.render(scene, camera);
      },
      raycastObjects,
      raycastGround,
      addShadowReceiver,
      parseGlbBase64,
      dispose() {
        renderer.dispose();
      },
    };
  }

  global.SonarThree = {
    version: "1.0.0",
    createRig,
  };
})(typeof window !== "undefined" ? window : globalThis);
