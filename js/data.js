/*
 * All site content lives here. Edit this file to change text, order or media.
 *
 * Mark a line TODO when it needs a fact only Nikita knows (software, hours, team role).
 * Such lines are hidden from the page until filled in: an empty string or empty array
 * simply leaves that line out.
 */

window.SITE = {
  name: 'Nikita Sanotskyi',
  roles: ['Level Artist', 'VFX', 'Lighting Artist'],
  // Shown only in Technical Overview.
  hiddenRoles: ['Technical Artist', 'Simulations', '3D Generalist'],

  summary:
    'BA in 3D Animation and VFX, DSW University Wrocław, 2026. VFX intern at NEXT QUEST. Open to roles in the EU or remote.',

  availability: 'Available for VFX / Technical Artist roles, EU / Remote',

  stats: [
    { value: '500', label: 'Hours of Houdini practice' },
    { value: '13', label: 'Learning 3D since age 13' },
    { value: 'BA', label: 'Degree in 3D Animation and VFX' },
    { value: '4+', label: 'Years of creative experience' },
  ],

  // The orange tape under the hero. logo is a file in assets/logos.
  ticker: [
    { name: 'Houdini Solaris', logo: 'houdini.svg' },
    { name: 'FLIP & Whitewater', logo: 'houdini.svg' },
    { name: 'Pyro', logo: 'houdini.svg' },
    { name: 'Karma XPU', logo: 'houdini.svg' },
    { name: 'MaterialX' },
    { name: 'USD / VEX' },
    { name: 'Nuke', logo: 'nuke.svg' },
    { name: 'Maya', logo: 'maya.svg' },
    { name: 'Unreal Engine', logo: 'unreal.svg' },
    { name: '3ds Max', logo: 'showreel/3ds-max.svg' },
    { name: 'Corona Renderer', logo: 'showreel/corona-renderer.svg' },
    { name: 'Substance Painter / Sampler', logo: 'showreel/substance-3d.svg' },
    { name: 'Photoshop', logo: 'showreel/photoshop.svg' },
    { name: 'Arnold' },
    { name: 'DaVinci Resolve', logo: 'showreel/davinci-resolve.svg' },
    { name: 'Procedural Tooling' },
  ],

  // The big marquee above the footer.
  marquee: "That's a wrap - Nikita Sanotskyi - Level Art / VFX / Lighting - ",

  contactText: 'Open to VFX, technical art and procedural tooling work. Primary contact email:',

  reel: {
    src: 'assets/video/demo_reel/Timeline_LQ.mp4',
    poster: 'assets/derived/reel_poster.webp',
    full: 'https://www.youtube.com/watch?v=Iu-vM3DWlQQ',
  },

  email: 'nuki3221@gmail.com',
  telegram: { handle: '@peoplu', url: 'https://t.me/peoplu', qr: 'assets/derived/telegram-qr.webp' },
  links: [
    { label: 'YouTube', icon: 'fa-brands fa-youtube', url: 'https://www.youtube.com/watch?v=Iu-vM3DWlQQ' },
    { label: 'ArtStation', icon: 'fa-brands fa-artstation', url: 'https://www.artstation.com/naeli' },
    { label: 'LinkedIn', icon: 'fa-brands fa-linkedin-in', url: 'https://www.linkedin.com/in/nikita-sanotskyi-573929323/' },
    { label: 'Instagram', icon: 'fa-brands fa-instagram', url: 'https://www.instagram.com/naeli.memo/' },
    { label: 'Telegram', icon: 'fa-brands fa-telegram', url: 'https://t.me/peoplu' },
  ],

  // plate: the same picture packed with depth and normals, so the visitor's light works on it.
  portraits: [
    { src: 'assets/images/portrait/DSC_9922-2.webp', plate: 'assets/plates/portrait-DSC_9922-2', alt: 'Nikita Sanotskyi in front of a pink neon sign' },
    { src: 'assets/images/portrait/DSC_9923.webp', plate: 'assets/plates/portrait-DSC_9923', alt: 'Nikita Sanotskyi under green neon light' },
    { src: 'assets/images/portrait/avatar.webp', plate: 'assets/plates/portrait-avatar', alt: 'Nikita Sanotskyi among pine branches' },
  ],

  // Skills, in pipeline order: each stage feeds the next.
  pipeline: [
    { stage: 'Model and real-time', tools: ['Maya', '3ds Max', 'Blender', 'ZBrush', 'Substance Painter', 'Substance Sampler', 'Unreal Engine', 'Unity'] },
    { stage: 'Procedural', tools: ['Houdini Solaris / LOPs', 'VOPs and VEX', 'USD workflows', 'Heightfields'] },
    { stage: 'FX, look-dev and render', tools: ['FLIP, Pyro, Whitewater', 'Karma XPU', 'Arnold (HtoA)', 'MaterialX', 'Light rigging'] },
    { stage: 'Comp and scripting', tools: ['Nuke', 'DaVinci Resolve', 'After Effects', 'Python'] },
  ],
  hardware: ['PC architecture', 'Water-cooling', '3D-printed parts', 'Hardware tuning'],

  experience: [
    {
      when: 'Sept 2025 – Aug 2026',
      role: 'VFX Artist Intern',
      where: 'NEXT QUEST',
      text: 'Built Houdini Solaris assets and shaders. Created FLIP, whitewater and pyro simulations, and debugged Karma XPU and VEX issues.',
    },
    {
      when: 'Team of 4',
      role: 'VFX Intern',
      where: 'Urban Veins project',
      text: 'Built a procedural Houdini generator for Tatooine-style environments, working in an Agile team of four.',
    },
    {
      when: 'Co-founder',
      role: 'University student club',
      where: 'Press Start',
      text: 'Co-founded and ran the club. Organised workshops and creative projects.',
    },
    {
      when: 'Techland tools',
      role: 'Developer tools exploration',
      where: 'Techland',
      text: 'Set up environments and placed assets with Techland developer tools.',
    },
    {
      when: '2021 – 2022',
      role: 'Lead, advert operations and campaigns',
      where: 'Office, Ukraine',
      text: 'Led a 10-person advertising team and ran campaign operations, including advertiser meetings.',
    },
  ],

  education: {
    degree: 'BA in 3D Animation and VFX for Film and Games',
    school: 'DSW University, Wrocław, Poland',
    year: '2026',
    thesis: 'Spaceship Models in Modern 3D Animation',
    supervisor: 'Adam Flamma',
    courses: {
      school: 'Rebelway',
      list: ['Cinematic Lighting in Houdini', 'Houdini Fundamentals', 'Houdini for 3D Artists', 'Fluid FX in Houdini'],
    },
  },

  /*
   * The first shot: the cruiser plate with the name standing behind the ship.
   * scene: how a plate is set in the film (js/film.js).
   *   box   [x, y, width] of the title in plate units (height of the frame = 1, centre = 0)
   *   boxP  the same on phones
   *   disp  how near the title stands: 0 far away, 1 right at the lens
   *   amb   how much of the shot shows without the key light
   *   key   brightness that parts a bright sky from what stands before it (fine edges)
   *   pan   slides the frame up or down behind the title on wide screens
   *   power strength of the key light on this shot (1 is normal)
   *   focus what a phone centres on, left to right (-0.5 to 0.5)
   */
  hero: { plate: 'light030', scene: { pan: -0.09, key: 0.5, box: [0, -0.285, 1.24], boxP: [0, -0.27, 0.66], disp: 0.4, color: '#ff5a1f', amb: 0.62, focus: 0.05 } },

  /*
   * Projects, strongest first.
   * crypto: the project's cryptomatte ID colour in Technical Overview.
   * media[0] is the final piece shown in the player in calm mode.
   * The rest are working clips, shown as passes in Technical Overview.
   */
  projects: [
    {
      id: 'razor',
      scene: { box: [0.02, -0.184, 0.8], boxP: [0, -0.23, 0.54], disp: 0.12, color: '#f2ede4', amb: 0.66, focus: 0.2 },
      tag: 'VFX & Sims',
      title: 'Razor Scene',
      kind: 'Dust and cloth simulation, final comp',
      crypto: '#ff4d8d',
      poster: 'assets/video/razor-scene/1080P_SQ_final_CC_dust_scene0-144_poster.webp',
      approach:
        'A procedural building generator sets the scene. Vellum cloth and pyro dust react to a hand-keyed ship. Rocks come from Heightfields. Every texture is hand-made, and the shot is lit with a custom three-point setup.',
      tools: ['Houdini procedural generator', 'Heightfields', 'Vellum cloth', 'Pyro dust', 'Keyframe animation', 'Custom shading', 'Karma'],
      problem:
        'Keeping the architecture varied while the cloth and dust simulations stayed stable around a moving, keyframed vessel.',
      numbers: [
        { value: '3', unit: 'months' },
        { value: '~70', unit: 'working hours' },
        { value: '~100', unit: 'render hours' },
      ],
      media: [
        { type: 'video', label: 'Final comp', src: 'assets/video/razor-scene/1080P_SQ_final_CC_dust_scene0-144.mp4' },
        { type: 'video', label: 'Vellum cloth', src: 'assets/video/razor-scene/vellum_case.mp4' },
        { type: 'video', label: 'Dust', src: 'assets/video/razor-scene/dush_case.mp4' },
      ],
    },
    {
      id: 'tatooine',
      scene: { key: 0.46, pan: -0.1, box: [0, -0.4, 1.36], boxP: [0, -0.33, 0.7], disp: 0.2, color: '#ff5a1f', amb: 0.72, focus: 0 },
      tag: 'Procedural / Tooling',
      title: 'Urban Veins',
      kind: 'Procedural desert town generator',
      crypto: '#36d6ff',
      poster: 'assets/video/turntable-tatooine/lq_poster.webp',
      approach:
        'A Houdini HDA that builds Tatooine-style exteriors: terrain, buildings, rocks and cables. Made by a team of four during the NEXT QUEST internship and presented as a turntable in 16:9 and 4:5.',
      tools: ['Houdini HDA', 'Karma CPU', 'Turntable camera rig'],
      problem:
        'Karma CPU renders showed noisy indirect glossy reflections. Fixed by correcting reflectivity on the non-metallic shaders and re-tuning bounce and quality settings.',
      numbers: [
        { value: '180+', unit: 'hours' },
        { value: '4', unit: 'people' },
      ],
      media: [
        { type: 'video', label: 'Turntable', src: 'assets/video/turntable-tatooine/turntable_only_final_16_9.mp4' },
        { type: 'video', label: 'Antenna', src: 'assets/video/turntable-tatooine/anthena_case.mp4' },
        { type: 'video', label: 'Generator', src: 'assets/video/turntable-tatooine/generative_case.mp4' },
      ],
    },
    {
      id: 'waterfall',
      scene: { box: [0.1, -0.31, 1.16], boxP: [0, -0.32, 0.68], disp: 0.52, color: '#f2ede4', amb: 0.86, power: 0.3, focus: 0.03 },
      tag: 'VFX & Sims',
      title: 'Waterfall',
      kind: 'FLIP and whitewater',
      crypto: '#ffd23f',
      poster: 'assets/video/waterfall/Active_Render.0635.webp',
      approach:
        'A Houdini FLIP waterfall with a whitewater shader built from scratch in MaterialX (mtlxstandard_surface, transmission and density-driven opacity) in place of the default kma_whitewater preset.',
      tools: ['Houdini FLIP', 'Whitewater', 'MaterialX', 'Karma'],
      problem:
        'The stock whitewater material fell apart up close, so foam and spray were shaded by hand for a more physically believable result.',
      numbers: [
        { value: '24M', unit: 'particles' },
        { value: '32', unit: 'sim hours' },
        { value: '68', unit: 'render hours' },
      ],
      media: [
        { type: 'video', label: 'Final', src: 'assets/video/waterfall/Water2.mp4' },
        { type: 'video', label: 'Test pass 1', src: 'assets/video/waterfall/untitled_3.mp4' },
        { type: 'video', label: 'Test pass 2', src: 'assets/video/waterfall/untitled_1.mp4' },
      ],
    },
    {
      id: 'light030',
      scene: { pan: -0.09, key: 0.5, box: [0, -0.29, 0.92], boxP: [0, -0.27, 0.64], disp: 0.4, color: '#f2ede4', amb: 0.4, power: 1.2, focus: 0.05 },
      tag: 'Lighting',
      title: 'Cruiser Forest',
      kind: 'Lighting, dark mood',
      crypto: '#7dff4d',
      poster: 'assets/video/lighting-030/Cruiser_forest_dark_mood_poster.webp',
      approach:
        'A lighting study of a cruiser over a forest valley, shown as the final dark-mood shot, a turntable of the ship and a walkthrough of the scene.',
      tools: ['Houdini Solaris', 'Karma', 'Nuke', 'DaVinci Resolve'],
      problem:
        'Keeping the ship readable against a dark, low-contrast forest, selling its scale through light and aerial perspective, and getting clean volumetric fog without noise or long render times.',
      numbers: [],
      media: [
        { type: 'video', label: 'Dark mood', src: 'assets/video/lighting-030/Cruiser_forest_dark_mood.mp4' },
        { type: 'video', label: 'Ship turntable', src: 'assets/video/lighting-030/turntable_cruiser.mp4' },
        { type: 'video', label: 'Walkthrough', src: 'assets/video/lighting-030/030_walkthrugh.mp4' },
      ],
    },
    {
      id: 'light010',
      scene: { box: [0, -0.215, 0.84], boxP: [0, -0.26, 0.64], disp: 0.12, color: '#f2ede4', amb: 0.72, focus: -0.25 },
      tag: 'Lighting',
      title: 'Full CGI Shot',
      kind: 'Cinematic lighting',
      crypto: '#b65cff',
      poster: 'assets/video/lighting-010/Screenshot 2026-06-21 191758.webp',
      approach:
        'Lighting for a fully CG shot, delivered as a preview and final square and cinemascope versions with comp-ready sequence output.',
      tools: ['Houdini Solaris', 'Karma', 'Nuke', 'DaVinci Resolve'],
      problem: 'Keeping the lighting readable across the preview and the final square and cinemascope formats.',
      numbers: [],
      media: [
        { type: 'video', label: 'Final', src: 'assets/video/lighting-010/lq.mp4' },
        { type: 'video', label: 'Lighting breakdown', src: 'assets/video/lighting-010/Lighting_010_case.mp4' },
        { type: 'video', label: 'Bomber turntable', src: 'assets/video/lighting-010/turntable_bomber.mp4' },
      ],
    },
    {
      id: 'light040',
      scene: { box: [0.06, -0.215, 1.1], boxP: [0, -0.28, 0.66], disp: 0.78, color: '#ff5a1f', amb: 1.1, power: 1.6, focus: 0.1 },
      tag: 'Lighting',
      title: 'Live Action and CGI',
      kind: 'Cinematic lighting',
      crypto: '#ff8a2a',
      poster: 'assets/video/lighting-040/poster.webp',
      approach:
        'Shot 040 combines live action with CG. Delivered a hold version with fixes, a colour-corrected cut for social, and a walkthrough of the setup.',
      tools: ['Houdini Solaris', 'Karma', 'Nuke', 'DaVinci Resolve'],
      problem: 'Settling the final look without losing the cinematic intensity of the shot.',
      numbers: [],
      media: [
        { type: 'video', label: 'Final', src: 'assets/video/lighting-040/hold_sh30_v002_fix_CC.mp4' },
        { type: 'video', label: 'Walkthrough', src: 'assets/video/lighting-040/040_walkthrrough.mp4' },
      ],
    },
    {
      id: 'unreal-engine-fake-trailer',
      scene: { box: [0.14, -0.22, 1.04], boxP: [0, -0.29, 0.66], disp: 0.3, color: '#f2ede4', amb: 1.1, power: 1.5, focus: 0.3 },
      tag: 'Unreal Engine',
      title: 'Fake Game Trailer',
      kind: 'Unreal Engine cinematic',
      crypto: '#3dffc0',
      poster: 'assets/video/fake_games/Render_Final_poster.webp',
      approach:
        'A trailer for a game that does not exist, made by a team of three to practise cinematic scenes in Unreal Engine. Motion capture, Mixamo animation and MetaHumans come together in one real-time sequence.',
      tools: ['Unreal Engine', 'Motion capture', 'Mixamo', 'MetaHumans'],
      problem: 'Blending motion-captured performances and character animation into one coherent sequence.',
      numbers: [{ value: '3', unit: 'people' }],
      media: [
        { type: 'video', label: 'Trailer', src: 'assets/video/fake_games/Render_Final.mp4' },
        { type: 'video', label: 'MetaHuman and animation breakdown', src: 'assets/video/fake_games/ue5_fake_game_breakdown.mp4' },
      ],
    },
    {
      id: 'unreal-engine-level-design',
      scene: { box: [0, -0.21, 1.1], boxP: [0, -0.24, 0.66], disp: 0.3, color: '#ffd23f', amb: 0.9, focus: 0.1 },
      tag: 'Environment Art',
      title: 'Underwater Snail',
      kind: 'Unreal Engine environment art',
      crypto: '#4d7cff',
      poster: 'assets/video/unreal-environment/snail_poster.webp',
      approach: 'A test assignment: a cartoon-style cinematic shot set in an underwater world.',
      tools: ['Unreal Engine', 'Maya', 'Substance 3D Painter', 'Photoshop', 'DaVinci Resolve'],
      problem: 'Getting a colourful, stylised look that still reads as cinematic.',
      numbers: [],
      media: [
        { type: 'video', label: 'Shot', src: 'assets/video/unreal-environment/snail.mp4' },
        { type: 'video', label: 'Environment', src: 'assets/video/unreal-environment/unreal-engine-environment-art.mp4' },
      ],
    },
    {
      id: 'architecture',
      scene: { box: [0, -0.3, 1.36], boxP: [0, -0.31, 0.68], disp: 1.2, color: '#ff5a1f', amb: 0.7, focus: 0 },
      tag: 'Environment Art',
      title: 'Architecture',
      kind: 'Visualisation',
      crypto: '#ff4dee',
      poster: 'assets/video/architecture/architecture-animation_poster.webp',
      approach: 'An architectural scene presented as an animation and three colour-corrected 4K stills.',
      tools: ['3ds Max', 'Corona Renderer', 'Photoshop', 'DaVinci Resolve'],
      problem: 'Presenting the building through motion and carefully framed stills.',
      numbers: [],
      media: [
        { type: 'video', label: 'Animation', src: 'assets/video/architecture/architecture-animation.mp4' },
        { type: 'image', label: 'Shot 040', src: 'assets/images/architecture/Shot_040_01_4k_cc.webp' },
        { type: 'image', label: 'Shot 030', src: 'assets/images/architecture/Shot_030_01_4k_cc.webp' },
        { type: 'image', label: 'Shot 020', src: 'assets/images/architecture/Shot_020_01_4k_cc.webp' },
      ],
    },
  ],

  // "More work" fan gallery under Work: pieces that are not one of the nine projects.
  // The middle card is the one shown first.
  more: [
    {
      id: 'cruiser-hover',
      tag: 'Lighting',
      title: 'Cruiser Hover',
      kind: 'Motion preview',
      poster: 'assets/derived/more/cruiser-hover.webp',
      text: 'A short motion preview from the Cruiser Forest lighting study: the ship holding over the valley in the dark mood.',
      tools: ['Houdini Solaris', 'Karma', 'Nuke'],
      media: [{ type: 'video', label: 'Motion preview', src: 'assets/video/lighting-030/output.mp4' }],
    },
    {
      id: 'cassette',
      tag: 'Hard Surface',
      title: 'Cassette Player',
      kind: 'Hard-surface asset',
      poster: 'assets/derived/more/cassette.webp',
      text: 'A retro cassette player modelled in Maya, textured in Substance 3D and rendered in Arnold as a low-key product shot.',
      tools: ['Maya', 'Substance 3D', 'Arnold'],
      media: [{ type: 'image', label: 'Render', src: 'assets/images/hard_surface/Telegram_ZAx7eilAeP.png' }],
    },
    {
      id: 'reel-frames',
      tag: 'Showreel',
      title: 'Showreel Frames',
      kind: 'Stills',
      poster: 'assets/images/showreel/vlc_zz82kyflsc.webp',
      text: 'Two stills from the showreel: the Full CGI Shot at sunset and a dark industrial interior.',
      tools: ['Houdini', 'Nuke', 'DaVinci Resolve'],
      media: [
        { type: 'image', label: 'Sunset', src: 'assets/images/showreel/vlc_zz82kyflsc.webp' },
        { type: 'image', label: 'Interior', src: 'assets/images/showreel/vlc_2zpHACD209.webp' },
      ],
    },
  ],
};
