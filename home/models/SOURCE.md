# Home scene model

`soldier.glb` is the rigged "Soldier" model (Idle, Walk, Run, TPose clips) from the
three.js examples, r149: https://github.com/mrdoob/three.js/tree/r149/examples/models/gltf

The model and its animations originate from Mixamo (Adobe). Check Mixamo's terms before
relying on this file long-term; replacing it with your own Mixamo export (same skeleton
names, `mixamorig*`) needs no code changes beyond the file path in `home/scene.js`.

The hood, cowl and cloak are added in code (`home/scene.js`); the sit pose is posed on
the skeleton at runtime.
