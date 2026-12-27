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

  play(key) {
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
    function impact(force) {
      tone(167*vary,43,.262,.41*force);
      tone(301*vary,81,.126,.23*force,.004,'triangle');
      air(720,175,.19,.65*force,.005);
      air(3270,1160,.087,.51*force,0,.001);
      metal(610*vary,.059*force,.008,.24);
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
      case 'punch':
        air(1810*vary,284,.168,.48,0,.037);
        tone(166,68,.161,.133,0,'sine',.029);
        break;
      case 'guard':
        air(418,1240,.14,.259,0,.019);
        tone(134,68,.152,.129,.037);
        break;
      case 'block':
        tone(189,79,.183,.275,0,'triangle');
        air(635,370,.122,.44);
        metal(374,.102,.005,.28);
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
      case 'counter':
        impact(1.25);
        tone(97,38,.393,.274,.013);
        metal(998,.104,.019,.68);
        break;
      case 'hit': impact(1); break;
      case 'hurt':
        tone(143,34,.355,.381,0,'triangle');
        air(1130,174,.263,.58);
        tone(86,39,.231,.202,.153);
        break;
      case 'burst':
        air(273,5430,.34,.437,0,.104);
        tone(79,710,.296,.19,0,'triangle',.101);
        tone(185,32,.612,.397,.105);
        air(4021,246,.445,.53,.105);
        metal(478,.112,.108,.96);
        break;
      case 'ko':
        tone(114,27,.926,.448);
        air(1180,90,.712,.584);
        metal(241,.194,.012,.81);
        for(const d of [.29,.498]) metal(840,.118,d,1.06);
        break;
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
