<script lang="ts">
  import { T } from '@threlte/core';
  import type { DirectionalLight } from 'three';

  function configureShadow(light: DirectionalLight): void {
    light.shadow.mapSize.set(2048, 2048);
    const shadowCamera = light.shadow.camera;
    shadowCamera.left = -7.5;
    shadowCamera.right = 7.5;
    shadowCamera.top = 7.5;
    shadowCamera.bottom = -7.5;
    shadowCamera.near = 1;
    shadowCamera.far = 35;
    shadowCamera.updateProjectionMatrix();
    light.shadow.bias = -0.0003;
    light.shadow.normalBias = 0.022;
  }
</script>

<T.AmbientLight intensity={0.08} />
<T.HemisphereLight args={['#9db8ff', '#0a0d14', 0.32]} />
<T.DirectionalLight
  color="#fff1dc"
  position={[5, 11.5, 7]}
  intensity={2.35}
  castShadow
  oncreate={configureShadow}
/>
<T.DirectionalLight color="#8fb4ff" position={[-6.5, 6, 5]} intensity={0.55} />
<T.DirectionalLight color="#6f9bff" position={[0, 5.5, -9]} intensity={0.9} />
