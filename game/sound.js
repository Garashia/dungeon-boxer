// Original procedural effects. Time is scheduled on the audio clock so a slow
// frame cannot bend a warning, clip its tail or delay the second tone.
export class Sound {
  constructor() {
    this.muted = false;
    this.step = 1;
    this.last = Object.create(null);
  }

  unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || this.muted) return;
    if (!this.ctx) {
      try {
        this.ctx = new Context({latencyHint:'interactive'});
        this.setup();
      } catch {
        this.ctx = null;
        return; // The game also works with audio disabled in browser settings.
      }
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(()=>{});
  }

  setMute(value) {
    this.muted = !!value;
    if (!this.ctx) return;
    const g = this.master.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(this.muted || document.hidden ? 0 : .77, t, .012);
  }

  setup() {
    const c=this.ctx, out=this.master=c.createGain(), dry=this.bus=c.createGain();
    const limit=c.createDynamicsCompressor();
    limit.threshold.value=-12;
    limit.knee.value=6;
    limit.ratio.value=6;
    limit.attack.value=.002;
    limit.release.value=.16;
    out.gain.value=.77;
    dry.connect(limit).connect(out).connect(c.destination);

    // Short, filtered, unequal reflections from the shaft walls.
    for(const side of [-1,1]) {
      const tap=c.createDelay(.2), damp=c.createBiquadFilter(), pan=c.createStereoPanner();
      const gain=c.createGain(), feedback=c.createGain();
      tap.delayTime.value=side<0 ? .074 : .108;
      damp.frequency.value=1800;
      pan.pan.value=side*.72;
      gain.gain.value=.135;
      feedback.gain.value=.25;
      dry.connect(tap).connect(damp).connect(gain).connect(pan).connect(limit);
      damp.connect(feedback).connect(tap);
    }

    // One shared white-noise buffer for leather, sliding metal and ventilation.
    this.grit=c.createBuffer(1,c.sampleRate*2,c.sampleRate);
    const values=this.grit.getChannelData(0);
    for(let i=0;i<values.length;i++) values[i]=Math.random()*2-1;

    // Engine and airflow drift in and out of phase at different rates.
    const engine=c.createGain();
    engine.gain.value=0;
    engine.gain.linearRampToValueAtTime(.35,c.currentTime+1.5);
    engine.connect(limit);
    for(const [freq,gain,rate] of [[73.42,.014,.072],[110,.007,.053],[147.15,.003,.129],[0,.047,.094]]) {
      const level=c.createGain(), lfo=c.createOscillator(), swing=c.createGain();
      lfo.frequency.value=rate;
      level.gain.value=gain;
      swing.gain.value=gain*.52;
      lfo.connect(swing).connect(level.gain);
      lfo.start();
      level.connect(engine);
      if(freq) {
        const body=c.createOscillator();
        body.frequency.value=freq;
        body.connect(level);
        body.start();
      } else {
        const air=c.createBufferSource(), filter=c.createBiquadFilter();
        air.buffer=this.grit;
        air.loop=true;
        filter.type='bandpass';
        filter.frequency.value=410;
        filter.Q.value=.68;
        air.connect(filter).connect(level);
        air.start();
      }
    }
    document.addEventListener('visibilitychange',()=>this.setMute(this.muted));
  }

  play(key, info) {
    if(!this.ctx || this.muted || document.hidden) return;
    const c=this.ctx, now=c.currentTime;
    if(now-this.last[key] < (key==='hover' ? .085 : .025)) return;
    this.last[key]=now;
    const vary=.95+Math.random()*.1;
    const voice=(node,start,duration,amp,attack,pan) => {
      const env=c.createGain();
      env.gain.setValueAtTime(0,start);
      env.gain.linearRampToValueAtTime(amp,start+attack);
      env.gain.exponentialRampToValueAtTime(.00008,start+duration);
      node.connect(env);
      if(pan) {
        const stereo=c.createStereoPanner();
        stereo.pan.value=pan;
        env.connect(stereo).connect(this.bus);
      } else env.connect(this.bus);
    };
    function tone(from,to,duration,amp,delay=0,type='sine',attack=.003,pan=0) {
      const source=c.createOscillator(), start=now+delay;
      source.type=type;
      source.frequency.setValueAtTime(from,start);
      source.frequency.exponentialRampToValueAtTime(to,start+duration*.78);
      voice(source,start,duration,amp,attack,pan);
      source.start(start);
      source.stop(start+duration);
    }
    const air=(from,to,duration,amp,delay=0,attack=.003,pan=0,q=.8) => {
      const source=c.createBufferSource(), filter=c.createBiquadFilter(), start=now+delay;
      source.buffer=this.grit;
      filter.type='bandpass';
      filter.Q.value=q;
      filter.frequency.setValueAtTime(from,start);
      filter.frequency.exponentialRampToValueAtTime(to,start+duration*.73);
      source.connect(filter);
      voice(filter,start,duration,amp,attack,pan);
      source.start(start,Math.random()*.5,duration);
    };
    const metal=(f,amp,delay=0,d=.45) => {
      [1,1.012,1.51,2.17,2.89,4.13].forEach((ratio,i)=>{
        const pitch=f*ratio;
        tone(pitch,pitch*.997,d/(1+i*.42),amp/(i+1),delay);
      });
    };
    function riff(notes,gap=.085,volume=.083,offset=0,duration=.53) {
      notes.forEach((semitones,i)=>{
        const start=offset+gap*i, pitch=293.665*2**(semitones/12);
        tone(pitch,pitch,duration,volume,start,'triangle',.008);
        tone(pitch*2.006,pitch*2,duration*.7,volume*.42,start);
        tone(pitch*1.002,pitch,duration*.68,volume*.23,start+.124);
      });
    }
    const {hand=1,high=true,tier=1,variant='straight',duration=.33}=info||{};
    const release=info?.stop ?? (key==='ko'?.26:key==='burst'?.2:key==='counter'?.125:.08);
    const pan=hand*.22;
    function impact() {
      const burst=key==='burst', counter=key==='counter', accent=tier-1;
      // Keep a jab crisp and dry. Stronger punches carry progressively
      // more low end and sustain without over-amplifying the initial snap.
      const mass=info?.weight ?? (burst?1:counter?.73:.53);
      const weight=.40+1.1*mass;
      const tuning=vary*(1.14-.27*mass)*(hand===1?.94:1.04);

      // A short glove snap over a slower, centred diaphragm. Pitch drops
      // before the gain falls, leaving several cycles at the chest frequency.
      const thud=c.createOscillator(), pitch=thud.frequency, tail=(high?.32:.39)*weight;
      pitch.setValueAtTime((high?231:186)*tuning,now);
      pitch.exponentialRampToValueAtTime((high?91:73)*tuning,now+.023);
      pitch.exponentialRampToValueAtTime(burst?36:48,now+.19);
      voice(thud,now,tail,.57*weight,.002);
      thud.start(now);
      thud.stop(now+tail);
      // Upper harmonics carry the strike on small speakers.
      tone((high?367:258)*tuning,107,.2,.27*weight,.004,'triangle',.001,pan);
      air(high?4080:1780,730,.062,(high?.78:.55)*(.72+mass*.45),0,.0006,pan);
      air(high?1070:620,185,.204,.32+.58*mass,.005,.004,pan);
      metal((high?896:428)*tuning,high?.077:.046,.007,(high?.31:.21)*weight);

      // The plates unload as simulation resumes. Wider arcs whip past
      // centre, rising blows vent upwards and heavy drives shed fragments.
      const lift=variant==='upper', arc=variant==='hook';
      air(lift?380:arc?2130:1340,lift?1740:270,.139+.03*accent,
          .18+.066*accent,release,.016,arc?-pan*1.8:-pan);
      if(tier>1 || counter || burst) {
        tone(lift?128:196,lift?276:63,.22,.124*weight,release,'triangle',.005,-pan);
        metal((counter?1210:734)*vary,counter?.09:.049,release+.009,.42);
      }
      if(variant==='drive' || tier===3 || burst) {
        air(3620,1180,.18,.31,release+.026,.002,pan*1.7,1.46);
        air(2260,920,.134,.23,release+.053,.002,-pan*2,1.93);
      }
    }
    switch (key) {
      case 'walk':
        this.step*=-1;
        tone(111*vary,47,.22,.21,0,'sine',.004,this.step*.26);
        air(664,160,.18,.35,.007,.005,this.step*.26);
        air(2340,880,.105,.127,.041);
        metal(840*vary,.014,.041,.23);
        break;
      case 'turn':
        air(980,430,.23,.19,0,.041);
        tone(480,210,.185,.034,.012,'triangle',.023);
        break;
      case 'wall':
        tone(125,63,.256,.21,0,'triangle');
        metal(281,.12,0,.48); air(1200,800,.107,.23);
        break;
      case 'hover': tone(850,1250,.065,.04); break;
      case 'select': riff([7,14],.046,.067,0,.24); break;
      case 'engage':
        air(290,3450,.55,.22,0,.225);
        tone(62,227,.54,.15,0,'triangle',.228);
        tone(176,48,.52,.31,.246);
        metal(291,.076,.25,.91);
        break;
      case 'bell':
        air(4100,1800,.065,.25);
        metal(840,.153,0,1.68);
        metal(1157,.057,.007,.95);
        break;
      case 'warning':
        for(const d of [0,.091]) tone(826,646,.128,.113,d,'triangle');
        break;
      case 'feint':
        tone(426,806,.175,.091,0,'triangle');
        air(1220,2770,.12,.152);
        break;
      case 'punch': {
        // Accelerate into the contact frame. Leave the attack transient to
        // the actual collision, including when a swing gets interrupted.
        const reach=.36*duration;
        air(1420*vary,520,.061,.21,0,.002,pan*2);
        air(340,variant==='upper'?2480:1590,reach+.028,.38,0,reach*.73,pan*1.8);
        tone(94,variant==='hook'?158:216,reach+.018,.079,0,'triangle',reach*.56,pan);
        if(tier>1 || variant==='drive')
          air(1770,410,reach*.79,.23,reach*.19,reach*.45,-pan);
        break;
      }
      case 'guard':
        air(418,1240,.14,.259,0,.019);
        tone(134,68,.152,.129,.037);
        break;
      case 'block':
        // A hard, shallow clank without the clean hit's low tail.
        tone(274*vary,142,.135,.23,0,'triangle',.002,pan);
        air(2050,640,.097,.53,0,.001,pan);
        metal(529*vary,.118,.004,.25);
        air(2480,870,.081,.19,release,.002,-pan);
        break;
      case 'duck':
        air(1430,83,.28,.42,0,.065)
        tone(217,53,.24,.11,0,'triangle',.034)
        break;
      case 'ducked':
        air(780,5250,.22,.28,0,.016,-.57)
        air(4280,547,.21,.23,.063,.034,.65)
        metal(996,.09,.134,.33)
        break;
      case 'dodge':
        air(590,2610,.288,.31,0,.065);
        air(1432,210,.248,.27,.049,.047);
        break;
      case 'perfect':
        tone(380,1760,.298,.079,0,'sine',.047);
        metal(1174.66,.076,.051,.64);
        air(2100,4900,.294,.118,.024,.033);
        break;
      case 'rank': {
        // Enter between the impact and its release. Each step picks up
        // the last pitch of the previous step, resolving at the top.
        const scale=[0,3,7,10,12,15,19,24], r=info?.rank;
        if(r>0 && r<=6 && !info.ko && info.kind!=='block')
          riff(scale.slice(r-1,r===6?8:r+1),.054,.091,.048,.245);
        break;
      }
      case 'hit':
      case 'counter':
      case 'burst':
        impact();
        if(info?.tech==='intercept'){
          metal(1433,.14,.012,.47);tone(493,184,.245,.21,.04,'triangle')
          air(4400,205,.42,.38,release*.72)
        }else if(info?.tech==='rising'){
          tone(89,547,.37,.157,.02,'triangle',.024)
          air(276,4710,.39,.57,.016,.116)
          metal(687,.11,release,.73)
        }
        if(key==='burst') {
          tone(81,412,release+.059,.132,.005,'triangle',release*.78);
          tone(149,35,.568,.32,release);
          air(3340,246,.383,.44,release);
          metal(478,.087,release+.003,.83);
        }
        break;
      case 'hurt':
        tone(143,34,.355,.381,0,'triangle');
        air(1130,174,.263,.58);
        tone(86,39,.231,.202,.153);
        break;
      case 'ko': {
        // The winning punch sounds at contact. Split the housing under
        // load, dump pressure on release, then slam down with the model.
        const floor=release+.72;
        metal(1172*vary,.129,.009,.57);
        air(4600,1460,.156,.64,.023,.001,-pan*2);
        air(2720,640,.142,.61,.074,.001,pan*2);
        tone(107,44,.498,.37,.108,'triangle');
        air(1180,90,.61,.54,release+.036);
        metal(241,.142,release+.049,.62);
        tone(604,91,.594,.098,release+.096,'triangle',.132,-pan);
        air(1410,292,.49,.51,release+.235,.196,pan);
        tone(132,35,.611,.71,floor);
        tone(248,71,.286,.35,floor+.007,'triangle');
        air(1330,110,.345,.88,floor,.001);
        metal(326*vary,.144,floor+.016,.53);
        for(const side of [-1,1]) {
          const at=floor+(side<0?.058:.121);
          air(4600,930,.189,.36,at,.001,side*.71,1.69);
          tone(side<0?1973:2567,918,.152,.051,at,'sine',.002,side*.74);
        }
        for(const d of [.139,.316]) metal(840,.112,floor+d,1.04);
        break;
      }
      case 'win':
        riff([-12,-5,0,3,7,14],.098,.114,0,.94);
        riff([-12,-5,0],.006,.089,.487,1.26);
        break;
      case 'loss': riff([0,-2,-5,-12,-17],.175,.103,0,1.12); break;
      case 'level': riff([0,7,12,15,19],.069,.094,0,.66); break;
      case 'unlock': metal(615,.068,0,.33); riff([7,12,14],.073,.092,.038); break;
      case 'loot': riff([12,19,24],.054,.077,0,.47); break;
      case 'lift':
        tone(53,145,.86,.162,0,'triangle',.312);
        air(163,1000,1.3,.296,0,.429);
        tone(116,44,.315,.264,.688);
        metal(419,.053,.723,.518);
        break;
      case 'clear':
        riff([-12,-5,0,3,7,14,12,7,10,14,19,17,15,12],.136,.106,0,1.24);
        for(const [i,root] of [-12,-14,-17,-12].entries()) {
          const t=i*.544;
          tone(97,41,.48,.193,t);
          riff([root,root+7],.025,.107,t,1.52);
        }
        metal(1174.66,.047,1.768,1.18);
        break;
    }
  }
}
