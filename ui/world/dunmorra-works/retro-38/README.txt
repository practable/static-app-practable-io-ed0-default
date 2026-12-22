DUNMORRA WORKS, demo build "retro 38" (22 December 2026)

To host it
  Put this folder on any web server and open index.html. There is nothing to build.
  It won't run by double-clicking index.html, because browsers block modules opened from a file.
  To try it on your own machine: open a terminal in this folder, run
      python3 -m http.server 8000
  and go to http://localhost:8000

What it needs
  A browser with WebGL 2, and an internet connection: three.js, three-mesh-bvh and Rapier load from
  cdn.jsdelivr.net, and the fonts from Google Fonts.
  Progress is kept in the visitor's own browser. Nothing is sent to a server.

Voices
  The recorded voices were made from the CSTR VCTK Corpus and the Alba speech corpus (University of
  Edinburgh, CC BY 4.0). The speech model that made them was first trained on data licensed for research
  use only, so treat this copy as a private demo and do not release it publicly.

Software: three.js (MIT), three-mesh-bvh (MIT), Rapier (Apache 2.0).
