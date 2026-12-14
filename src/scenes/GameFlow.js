import Phaser from 'phaser';

const STYLE = { paper: 0xfffbef, ink: '#355b58', soft: '#58766d', green: 0x70a985, coral: 0xd98269, purple: 0x9588b8 };

const ROUNDS = [
  {
    title: 'Water warning', rumor: 'WATER UNSAFE!', duration: 100, actions: 8, spreadMs: 10500, starters: [4],
    sources: [
      {tag:'OFFICIAL',title:'Town water report',source:'Town Water Office / Today, 8:10 AM',reliability:'high',teaser:'Current test summary from the town lab.',detail:'All 12 neighborhood samples passed the fictional town safety checklist. It is dated today and signed by the town water officer.',why:'Current, first-hand, directly about drinking-water quality, and signed by the responsible office.'},
      {tag:'SOCIAL POST',title:'A post going around',source:'MapleMornings / shared 46 times',reliability:'low',teaser:'A worried post with no source attached.',detail:'The post repeats the warning but links to no report. Its photo is an old muddy garden puddle, not a water sample.',why:'Shares and urgency do not verify a claim. There is no source, and the photo is unrelated.'},
      {tag:'NOTICE',title:'Maple Street roadworks',source:'Town noticeboard / Monday',reliability:'medium',teaser:'A notice about digging near the sidewalk.',detail:'The notice describes sidewalk repairs and says nothing about pipes or water tests.',why:'The notice is authentic but unrelated to water safety. A real source can still be irrelevant.'},
      {tag:'LOCAL TIP',title:'Bring a bottle',source:'Corner shop note / today',reliability:'low',teaser:'A shop advertises reusable water bottles.',detail:'The shop started a bottle promotion this morning. It is a sales message, not a health warning.',why:'Commercial interest and no test results make this poor evidence.'},
    ],
  },
  {
    title: 'Market closure', rumor: 'MARKET CLOSING!', duration: 95, actions: 9, spreadMs: 7900, starters: [4,7],
    sources: [
      {tag:'OFFICIAL',title:'Market association update',source:'Willow Market Association / Today, 9:00 AM',reliability:'high',teaser:'A signed notice from the market board.',detail:'The fictional association confirms the market is open all week. The only closure is a two-hour power test after closing time on Friday.',why:'It is current, signed by the organization responsible, and directly addresses the closure claim.'},
      {tag:'SOCIAL POST',title:'The empty-stall photo',source:'@MarketWatcher / reposted 81 times',reliability:'low',teaser:'A photo caption says the market is shutting.',detail:'The photo was taken before opening on a rainy Tuesday. The caption provides no source for a closure.',why:'The caption is unsupported and the image lacks context. Reposts add no confirmation.'},
      {tag:'WORKER CHAT',title:'A message from a cousin',source:'Private group screenshot / undated',reliability:'medium',teaser:'Someone says vendors were told to leave.',detail:'The message is cropped and undated. It refers to vendors moving tables for the Friday power test.',why:'A second-hand, cropped message is incomplete. Its detail matches a temporary setup change, not a closure.'},
      {tag:'NOTICE',title:'Library hours change',source:'Town library / Today',reliability:'low',teaser:'A nearby building has shorter hours.',detail:'The library is closing early for staff training. The notice does not mention the market.',why:'This is a genuine notice about a different place, so it cannot verify the market rumor.'},
    ],
  },
  {
    title: 'Emergency alert', rumor: 'EVACUATE NOW!', duration: 90, actions: 10, spreadMs: 5600, starters: [4,7],
    sources: [
      {tag:'OFFICIAL',title:'Town safety status',source:'Fictional Emergency Desk / Today, 11:42 AM',reliability:'high',teaser:'A live status update from the town desk.',detail:'The fictional desk reports no emergency in the square. The alert channel has issued no evacuation instruction.',why:'It is current, first-hand, and from the authority responsible for local emergency instructions.'},
      {tag:'VOICE CLIP',title:'The urgent recording',source:'Forwarded audio / unknown sender',reliability:'low',teaser:'A clipped voice says to leave the square.',detail:'The clip has no date, location, or named speaker. A cut removes the sentence before and after the warning.',why:'An anonymous, edited clip cannot establish who spoke or what situation it describes.'},
      {tag:'OLD ALERT',title:'Practice drill reminder',source:'Town archive / last spring',reliability:'medium',teaser:'A real evacuation practice from months ago.',detail:'The archived notice is for a completed safety drill last spring. It is not a current emergency.',why:'The original is authentic, but its date makes it irrelevant to the current claim.'},
      {tag:'LIVE UPDATE',title:'Square is open',source:'Fictional town camera note / Today',reliability:'medium',teaser:'A volunteer reports normal activity.',detail:'A volunteer saw the square open a few minutes ago. The note is recent but is not an official safety assessment.',why:'It is a useful clue, but a volunteer observation is less authoritative than the emergency desk.'},
    ],
  },
];

const PEOPLE = [
  {name:'Mina',type:'skeptical',pref:'direct'}, {name:'Ari',type:'trusting',pref:'community'},
  {name:'Jo',type:'cautious',pref:'notice'}, {name:'Sam',type:'influential',pref:'community'},
  {name:'Lee',type:'skeptical',pref:'direct'}, {name:'Noor',type:'cautious',pref:'notice'},
  {name:'Kit',type:'influential',pref:'community'}, {name:'Bo',type:'skeptical',pref:'direct'},
  {name:'Remy',type:'trusting',pref:'community'}, {name:'Tavi',type:'cautious',pref:'notice'},
];

const METHOD = {
  notice: {label:'Official notice',color:0x719b87},
  community: {label:'Trusted neighbor',color:0x9588b8},
  direct: {label:'Personal explanation',color:0xd58970},
};

// A small social graph aligned with the town layout. The edge values represent familiarity.
const NETWORK = [
  [[7,1.3],[1,.8]], [[0,.8],[3,.8],[7,1.1]], [[3,1.2],[8,.7]], [[1,.8],[2,1.2],[4,1.1]],
  [[3,1.1],[5,1.3],[6,.8]], [[4,1.3],[6,.9],[9,.8]], [[4,.8],[5,.9],[9,1.2]],
  [[0,1.3],[1,1.1],[8,.8]], [[2,.7],[7,.8],[9,1.2]], [[5,.8],[6,1.2],[8,1.2]],
];

export default class GameFlow {
  constructor(scene) {
    this.s=scene;
    this.roundScores=[];
    this.totalRumorReach=0;
    this.totalCorrected=0;
    this.totalVerified=0;
    this.totalAttempts=0;
    this.totalActions=0;
    this.totalActionsLeft=0;
    this.roundIndex=0;
    this.gameOver=false;
    this.statusBubbles=new Map();
    this.roleBadges=new Map();
    this.connectionEffects=[];
    this.createHud();
    this.peopleData=PEOPLE;
    scene.people.forEach((person,index)=>{
      // A dedicated centered zone follows the visible figure. The character
      // drawing is taller than its container origin, so its old hit rectangle
      // sat below the artwork and made mouse clicks unreliable.
      person.disableInteractive();
      const hitZone=scene.add.zone(person.x,person.y-15,68,84).setDepth(25).setInteractive({useHandCursor:true});
      hitZone.on('pointerdown',()=>this.onPersonClick(index));
      hitZone.on('pointerover',()=>{
        if(this.stage==='correct'&&this.statuses[index]==='affected')person.setScale(1.07);
      });
      hitZone.on('pointerout',()=>person.setScale(1));
      this.peopleHitZones??=[];
      this.peopleHitZones.push(hitZone);
    });
    this.startRound(0);
  }

  createHud() {
    const s=this.s;
    const left=s.add.graphics().setDepth(20);
    left.fillStyle(0xf9fff6,.96).fillRoundedRect(28,98,430,84,18);
    left.lineStyle(1,0x8db9a5,.8).strokeRoundedRect(28,98,430,84,18);
    const right=s.add.graphics().setDepth(20);
    right.fillStyle(0xf9fff6,.96).fillRoundedRect(880,98,372,98,18);
    right.lineStyle(1,0x8db9a5,.8).strokeRoundedRect(880,98,372,98,18);
    this.timerText=this.text(51,104,'01:40',25,'#355b58','700');
    this.timerLabel=this.text(52,145,'TIME LEFT',12,'#56776d','700',1.2);
    s.add.rectangle(144,139,1,48,0xaac9bc,.9).setDepth(21);
    this.affectedText=this.text(168,104,'1',25,'#d97e68','700');
    this.affectedLabel=this.text(169,145,'AFFECTED',12,'#56776d','700',1.1);
    s.add.rectangle(273,139,1,48,0xaac9bc,.9).setDepth(21);
    this.correctedText=this.text(297,104,'0',25,'#55916e','700');
    this.correctedLabel=this.text(298,145,'CORRECTED',12,'#56776d','700',1.1);
    this.stageTitle=this.text(640,103,'ROUND 1 / 3',13,'#54786c','700',1.4).setOrigin(.5,0);
    this.stageHint=this.text(640,128,'Water warning',17,'#355b58','600').setOrigin(.5,0);
    this.apText=this.text(903,111,'AP 8 LEFT',13,'#355b58','700',.8);
    this.progressLabel=this.text(902,158,'CORRECTION PROGRESS',11,'#56776d','700',1.1);
    this.progressCount=this.text(1228,157,'0 / 1',12,'#355b58','700').setOrigin(1,0);
    this.progressBg=s.add.graphics().setDepth(21);
    this.instructionBg=s.add.graphics().setDepth(20);
    this.instruction=s.add.text(640,670,'',{fontFamily:'DM Sans, sans-serif',fontSize:'15px',fontStyle:'600',color:'#355b58',align:'center',wordWrap:{width:1000},padding:{x:18,y:9}}).setOrigin(.5).setDepth(21);
    this.methods=[];
    this.actionButton=null;
  }

  text(x,y,value,size,color,weight='500',letterSpacing=0) {
    return this.s.add.text(x,y,value,{fontFamily:'DM Sans, sans-serif',fontSize:`${size}px`,fontStyle:weight,color,letterSpacing}).setDepth(21);
  }

  setInstruction(message) {
    if(!this.instruction?.active)return;
    this.instruction.setText(message);
    const b=this.instruction.getBounds(), width=Math.min(1020,b.width+40);
    this.instructionBg.clear().fillStyle(0xfffbef,.97).fillRoundedRect(640-width/2,b.y-5,width,b.height+10,14);
  }

  makeButton(x,y,w,h,label,color,onClick,parent=null) {
    const s=this.s, button=s.add.container(x,y), bg=s.add.graphics();
    bg.fillStyle(0x385c52,.18).fillRoundedRect(-w/2+1,-h/2+4,w,h,14);
    bg.fillStyle(color).fillRoundedRect(-w/2,-h/2,w,h,14);
    bg.fillStyle(0xffffff,.18).fillRoundedRect(-w/2+5,-h/2+4,w-10,Math.max(8,h*.3),10);
    const text=s.add.text(0,0,label,{fontFamily:'DM Sans, sans-serif',fontSize:'16px',fontStyle:'700',color:'#fffdf1',align:'center',wordWrap:{width:w-22}}).setOrigin(.5);
    button.add([bg,text]);
    button.setSize(w,h).setInteractive(new Phaser.Geom.Rectangle(0,0,w,h),Phaser.Geom.Rectangle.Contains);
    button.on('pointerover',()=>button.setScale(1.025));
    button.on('pointerout',()=>button.setScale(1));
    button.on('pointerdown',onClick);
    button.setData('label',text).setData('background',bg).setData('buttonColor',color);
    if(parent)parent.add(button);else button.setDepth(22);
    return button;
  }

  setButtonText(button,label) { button?.getData('label')?.setText(label); }

  spendActions(count,reason) {
    if(this.gameOver||this.stage==='roundSummary'||this.stage==='campaignResults'||this.actionPoints<=0){
      this.setInstruction('This round is over. Continue from the round summary to keep playing.');
      return false;
    }
    if(this.actionPoints<count){
      const message=`Not enough action points for ${reason}. Choose a lower-cost action or conserve points next time.`;
      this.setInstruction(message);
      if(this.evidenceFooter?.active)this.evidenceFooter.setText(message);
      if(this.verdictFeedback?.active)this.verdictFeedback.setText(message);
      return false;
    }
    this.actionPoints-=count;
    this.updateHud();
    if(this.actionPoints===0){
      // Let the current action finish synchronously, then close the round on
      // the next Phaser tick so its final outcome is included in the summary.
      this.apExhaustionEvent?.remove();
      this.apExhaustionEvent=this.s.time.delayedCall(0,()=>{
        if(this.actionPoints===0&&!this.gameOver&&this.stage!=='roundSummary'&&this.stage!=='campaignResults')this.finishRound('ap');
      });
    }
    return true;
  }

  startRound(index) {
    this.modal?.destroy(true); this.modal=null;
    this.cleanupRoundObjects();
    this.roundIndex=index;
    this.config=ROUNDS[index];
    this.statuses=this.s.people.map(()=> 'clear');
    this.config.starters.forEach((personIndex)=>{this.statuses[personIndex]='affected';});
    this.peopleData=PEOPLE;
    this.actionPoints=this.config.actions;
    this.initialActions=this.config.actions;
    this.timeLeft=this.config.duration;
    this.stage='brief';
    this.verified=false;
    this.selectedMethod=null;
    this.selectedEvidence=null;
    this.checkedEvidence=new Set();
    this.investigationCount=0;
    this.verificationAttempts=0;
    this.verificationCorrect=0;
    this.bestEvidenceUsed=false;
    this.officialUsed=false;
    this.roundStartedAt=this.s.time.now;
    this.nextSpreadAt=Infinity;
    this.stageTitle.setText(`FICTIONAL ROUND ${index+1} / 3`);
    this.stageHint.setText(this.config.title);
    this.s.people.forEach((person,index)=>{
      const palette=person.getData('palette');
      if(palette)this.s.drawOutfit(person.getData('outfit'),palette.body,palette.accent);
      person.setScale(1);
    });
    this.updateHud();
    this.showRoundBrief();
  }

  cleanupRoundObjects() {
    this.clockEvent?.remove(); this.spreadEvent?.remove();
    this.statusBubbles.forEach((bubble)=>bubble?.destroy()); this.statusBubbles.clear();
    this.roleBadges.forEach((badge)=>badge?.destroy()); this.roleBadges.clear();
    this.connectionEffects.forEach((line)=>line?.destroy()); this.connectionEffects=[];
    this.methods.forEach((button)=>button?.destroy()); this.methods=[];
    this.actionButton?.destroy(); this.actionButton=null;
  }

  showRoundBrief() {
    const startNames=this.config.starters.map(index=>PEOPLE[index].name).join(' and ');
    const message=this.config.rumor;
    const modal=this.beginModal(`Round ${this.roundIndex+1} / 3: ${this.config.title}`,
      `FICTIONAL SCENARIO  |  ${message}  Starting sources: ${startNames}. Influential people forward faster; cautious and skeptical neighbors slow the chain.`);
    this.addModalText(modal,135,320,'You have a limited action budget. Investigate, inspect evidence, verify the claim, then choose how to correct the people who received it.\n\nPeople key: C cautious  |  T trusting  |  I influential  |  S skeptical',16,'#496a61',1000);
    this.makeButton(640,483,260,52,`Start round ${this.roundIndex+1}`,0x70a985,()=>this.beginRoundPlay(),modal);
    this.setInstruction('Three fictional rumors. Each round gives you a new source network and a limited action budget.');
  }

  beginRoundPlay() {
    if(this.gameOver)return;
    this.modal?.destroy(true); this.modal=null;
    this.stage='spread';
    this.nextSpreadAt=this.s.time.now+this.config.spreadMs;
    this.stageTitle.setText(`FICTIONAL ROUND ${this.roundIndex+1} / 3`);
    this.stageHint.setText(this.config.title);
    this.setInstruction(`${this.config.rumor} Watch the links: influential neighbors can carry it quickly. Investigate when ready.`);
    this.actionButton=this.makeButton(1095,122,200,48,'Investigate  (1 AP)',0xd98269,()=>this.investigate());
    this.actionButton.setDepth(22);
    this.config.starters.forEach((personIndex)=>this.setAffected(personIndex,null,true));
    this.clockEvent=this.s.time.addEvent({delay:1000,loop:true,callback:()=>{
      if(this.stage==='brief'||this.stage==='roundSummary'||this.stage==='campaignResults'||this.gameOver)return;
      this.timeLeft=Math.max(0,this.timeLeft-1);
      this.updateHud();
      if(!this.timeLeft)this.finishRound('timeout');
    }});
    this.spreadEvent=this.s.time.addEvent({delay:450,loop:true,callback:()=>this.spreadTick()});
  }

  updateHud() {
    if(!this.timerText?.active)return;
    const affected=this.statuses?.filter(status=>status==='affected').length||0;
    const corrected=this.statuses?.filter(status=>status==='corrected').length||0;
    const reached=affected+corrected;
    const mins=Math.floor((this.timeLeft||0)/60), secs=(this.timeLeft||0)%60;
    this.timerText.setText(`${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`);
    this.affectedText.setText(String(affected));
    this.correctedText.setText(String(corrected));
    this.apText.setText(`AP ${this.actionPoints??0} LEFT`);
    this.apText.setColor((this.actionPoints||0)<=2?'#c26e60':'#355b58');
    this.progressCount.setText(`${corrected} / ${reached}`);
    this.progressBg.clear().fillStyle(0xe5eee6).fillRoundedRect(902,174,326,9,5);
    const fill=326*(corrected/Math.max(reached,1));
    if(fill)this.progressBg.fillStyle(0x76b88d).fillRoundedRect(902,174,fill,9,5);
  }

  spreadTick() {
    if(!['spread','investigate','verify','correct'].includes(this.stage)||this.gameOver||this.s.time.now<this.nextSpreadAt)return;
    const candidateScores=new Map();
    this.statuses.forEach((status,source)=>{
      if(status!=='affected')return;
      const sourceType=PEOPLE[source].type;
      const sourceWeight=sourceType==='influential'?1.8:sourceType==='trusting'?1.2:sourceType==='cautious'?.8:.62;
      NETWORK[source].forEach(([target,relationship])=>{
        if(this.statuses[target]!=='clear')return;
        const targetType=PEOPLE[target].type;
        const receiverWeight=targetType==='trusting'?1.35:targetType==='influential'?1.25:targetType==='cautious'?.86:.62;
        const score=relationship*sourceWeight*receiverWeight;
        const old=candidateScores.get(target);
        if(!old||score>old.score)candidateScores.set(target,{score,source});
      });
    });
    if(!candidateScores.size)return;
    const [target,best]=[...candidateScores.entries()].sort((a,b)=>b[1].score-a[1].score)[0];
    this.setAffected(target,best.source,false);
    const influential=PEOPLE[best.source].type==='influential';
    const pace=this.actionPoints===0?0.65:1;
    this.nextSpreadAt=this.s.time.now+this.config.spreadMs*pace*(influential?.72:1);
    this.updateHud();
    if(this.stage==='correct')this.setInstruction(`${PEOPLE[best.source].name} forwarded it to ${PEOPLE[target].name}. Choose quickly; the network is still active.`);
  }

  setAffected(index,sourceIndex=null,initial=false) {
    if(this.statuses[index]!=='clear'&&!(initial&&this.statuses[index]==='affected'))return;
    this.statuses[index]='affected';
    const person=this.s.people[index];
    this.s.drawOutfit(person.getData('outfit'),0xe98b70,0xf3b77d);
    this.addRoleBadge(index);
    const idleBubbleFor={0:0,4:1,7:2,6:3}[index];
    if(idleBubbleFor!==undefined)this.s.bubbles[idleBubbleFor]?.destroy();
    this.statusBubbles.set(index,this.makeSpeechBubble(index,this.config.rumor));
    if(sourceIndex!==null){
      this.showConnection(sourceIndex,index,false);
      this.s.cameras.main.shake(110,.0012);
      this.s.tweens.add({targets:person,scale:1.14,duration:150,yoyo:true,ease:'Back.Out'});
    }
    if(initial){
      this.s.tweens.add({targets:person,angle:person.angle+(index%2?3:-3),duration:180,yoyo:true,ease:'Sine.easeOut'});
    }
  }

  addRoleBadge(index) {
    if(this.roleBadges.has(index))return;
    const person=this.s.people[index], type=PEOPLE[index].type;
    const styles={cautious:[0x72a98b,'C'],trusting:[0x85a9c4,'T'],influential:[0xd69469,'I'],skeptical:[0x9588b8,'S']};
    const [color,label]=styles[type], group=this.s.add.container(20,-47);
    group.add([this.s.add.circle(0,0,10,color).setStrokeStyle(1.5,0xfffbef),this.s.add.text(0,-1,label,{fontFamily:'DM Sans',fontSize:'10px',fontStyle:'700',color:'#fff'}).setOrigin(.5)]);
    person.add(group);
    this.roleBadges.set(index,group);
  }

  showConnection(from,to,isCorrection) {
    const a=from===10?{x:640,y:326}:this.s.people[from],b=this.s.people[to];
    const g=this.s.add.graphics().setDepth(3);
    const color=isCorrection?0x69aa83:0xe38a70;
    g.lineStyle(isCorrection?4:5,color,isCorrection?.86:.9).beginPath().moveTo(a.x,a.y-15).lineTo(b.x,b.y-15).strokePath();
    this.connectionEffects.push(g);
    this.s.tweens.add({targets:g,alpha:0,duration:isCorrection?1650:2100,delay:80,onComplete:()=>{g.destroy();this.connectionEffects=this.connectionEffects.filter(line=>line!==g);}});
  }

  makeSpeechBubble(index,message) {
    const person=this.s.people[index], width=Math.min(190,Math.max(138,message.length*7+24));
    const bubble=this.s.add.container(person.x,person.y-68).setDepth(15), bg=this.s.add.graphics();
    bg.fillStyle(0xfff8e9,.98).fillRoundedRect(-width/2,-17,width,34,13);
    bg.fillPoints([{x:-6,y:14},{x:1,y:23},{x:8,y:14}],true);
    bg.fillStyle(0xe58368).fillCircle(-width/2+13,0,3.5);
    bubble.add([bg,this.s.add.text(5,0,message,{fontFamily:'DM Sans',fontSize:'11px',fontStyle:'700',color:'#76534b',align:'center',wordWrap:{width:width-23}}).setOrigin(.5)]);
    bubble.setAlpha(0);
    this.s.tweens.add({targets:bubble,alpha:1,duration:240,ease:'Sine.easeOut'});
    return bubble;
  }

  setBubble(index,message) {
    this.statusBubbles.get(index)?.destroy();
    this.statusBubbles.set(index,this.makeSpeechBubble(index,message));
  }

  investigate() {
    if(this.gameOver||this.verified||!['spread','verify'].includes(this.stage))return;
    if(!this.spendActions(1,'opening an investigation'))return;
    this.investigationCount++;
    this.stage='investigate';
    this.spreadEvent.paused=true;
    this.stageTitle.setText(`ROUND ${this.roundIndex+1} / 3 - INVESTIGATE`);
    this.stageHint.setText('Inspect sources. Checking each source costs 1 AP.');
    this.setInstruction('Pick sources to inspect, then use the strongest source to make your call. Spreading pauses during inspection.');
    this.showEvidence();
  }

  beginModal(title,subtitle,tag='FICTIONAL SCENARIO') {
    this.modal?.destroy(true);
    const s=this.s;
    this.modal=s.add.container(0,0).setDepth(50);
    const shade=s.add.rectangle(640,360,1280,720,0x315d56,.48).setInteractive();
    const card=s.add.graphics();
    card.fillStyle(0x456b61,.16).fillRoundedRect(76,145,1128,500,28);
    card.fillStyle(STYLE.paper,.99).fillRoundedRect(70,137,1140,500,26);
    card.lineStyle(1,0xffffff,.95).strokeRoundedRect(70,137,1140,500,26);
    const label=s.add.text(120,164,tag,{fontFamily:'DM Sans',fontSize:'12px',fontStyle:'700',letterSpacing:1.8,color:'#80a994'});
    const heading=s.add.text(120,185,title,{fontFamily:'Fraunces, Georgia, serif',fontSize:'29px',fontStyle:'600',color:'#355b58'});
    const desc=s.add.text(120,226,subtitle,{fontFamily:'DM Sans',fontSize:'15px',fontStyle:'500',color:'#58746b',wordWrap:{width:1035,lineSpacing:4}});
    this.modal.add([shade,card,label,heading,desc]);
    s.tweens.add({targets:this.modal,alpha:{from:0,to:1},duration:200,ease:'Sine.easeOut'});
    return this.modal;
  }

  addModalText(parent,x,y,message,size=15,color='#496a61',width=900) {
    const text=this.s.add.text(x,y,message,{fontFamily:'DM Sans',fontSize:`${size}px`,fontStyle:'600',color,wordWrap:{width,lineSpacing:4}});
    parent.add(text); return text;
  }

  showEvidence() {
    const modal=this.beginModal(`Round ${this.roundIndex+1} evidence`,`${this.config.title}: ${this.config.rumor}  Select a source to inspect its details and reliability.`,`${this.timeLabelForScenario()}  |  SOURCES ARE FICTIONAL`);
    const sources=this.config.sources, cardW=515, cardH=132, centers=[370,910], rows=[340,483];
    this.evidenceCards=[];
    sources.forEach((source,index)=>{
      const group=this.s.add.container(centers[index%2],rows[Math.floor(index/2)]), bg=this.s.add.graphics();
      const draw=()=>{
        bg.clear();
        const selected=index===this.selectedEvidence;
        bg.fillStyle(selected?0xf0f8ed:0xffffff,1).fillRoundedRect(-cardW/2,-cardH/2,cardW,cardH,17);
        bg.lineStyle(selected?3:1,selected?0x83b18f:0xcbdccf,1).strokeRoundedRect(-cardW/2,-cardH/2,cardW,cardH,17);
        const colors={high:0x5d9a78,medium:0x9588b8,low:0xd98269};
        bg.fillStyle(colors[source.reliability]).fillRoundedRect(-cardW/2+15,-cardH/2+12,112,21,8);
      };
      draw();
      const tag=this.s.add.text(-cardW/2+23,-cardH/2+22,source.tag,{fontFamily:'DM Sans',fontSize:'10px',fontStyle:'700',letterSpacing:.6,color:'#fff'}).setOrigin(0,.5);
      const title=this.s.add.text(-cardW/2+16,-cardH/2+42,source.title,{fontFamily:'DM Sans',fontSize:'16px',fontStyle:'700',color:'#355b58',wordWrap:{width:cardW-40}});
      const from=this.s.add.text(-cardW/2+16,-cardH/2+65,source.source,{fontFamily:'DM Sans',fontSize:'11px',fontStyle:'600',color:'#71887f',wordWrap:{width:cardW-40}});
      const teaser=this.s.add.text(-cardW/2+16,-cardH/2+86,source.teaser,{fontFamily:'DM Sans',fontSize:'12px',fontStyle:'500',color:'#496a61',wordWrap:{width:cardW-40,lineSpacing:2}});
      const mark=this.s.add.text(cardW/2-16,-cardH/2+22,this.checkedEvidence.has(index)?'CHECKED':'OPEN',{fontFamily:'DM Sans',fontSize:'9px',fontStyle:'700',color:'#7b9c8d'}).setOrigin(1,.5);
      group.add([bg,tag,title,from,teaser,mark]);
      group.setSize(cardW,cardH).setInteractive(new Phaser.Geom.Rectangle(0,0,cardW,cardH),Phaser.Geom.Rectangle.Contains);
      group.on('pointerdown',()=>this.inspectEvidence(index));
      modal.add(group); this.evidenceCards.push(group);
    });
    this.evidenceFooter=this.s.add.text(640,559,`Checked ${this.checkedEvidence.size} source(s). Inspect at least three to compare reliability.`,{fontFamily:'DM Sans',fontSize:'13px',fontStyle:'600',color:'#688078',align:'center',wordWrap:{width:990}}).setOrigin(.5);
    modal.add(this.evidenceFooter);
    if(this.checkedEvidence.size>=3)this.addEvidenceDecisionButton();
  }

  timeLabelForScenario() { return `ROUND ${this.roundIndex+1} / 3`; }

  inspectEvidence(index) {
    const source=this.config.sources[index];
    if(!this.checkedEvidence.has(index)){
      if(!this.spendActions(1,'checking this source'))return;
      this.checkedEvidence.add(index);
    }
    this.selectedEvidence=index;
    this.showEvidenceDetail(index);
  }

  showEvidenceDetail(index) {
    const source=this.config.sources[index];
    const colors={high:'#4e8e69',medium:'#766b9c',low:'#b06a58'};
    const modal=this.beginModal(source.title,source.source,`${source.reliability.toUpperCase()} RELIABILITY  |  FICTIONAL SOURCE`);
    this.addModalText(modal,125,292,'WHAT IT SAYS',11,'#63877a',1000).setLetterSpacing(1.2);
    this.addModalText(modal,125,314,source.detail,16,'#405f58',1000).setLineSpacing(5);
    this.addModalText(modal,125,390,'WHY IT IS (OR ISN’T) RELIABLE',11,'#63877a',1000).setLetterSpacing(1.2);
    this.addModalText(modal,125,412,source.why,16,colors[source.reliability],1000).setLineSpacing(5);
    this.makeButton(442,558,220,46,'Back to sources',0x719b87,()=>this.showEvidence(),modal);
    if(this.checkedEvidence.size>=3)this.makeButton(838,558,250,46,'Use this source',0x70a985,()=>this.presentClaim(),modal);
    else this.addModalText(modal,640,510,`Inspect ${3-this.checkedEvidence.size} more source${this.checkedEvidence.size===2?'':'s'} to compare and classify.`,13,'#71887f',560).setOrigin(.5,0).setAlign('center');
  }

  addEvidenceDecisionButton() {
    if(this.checkedEvidence.size<3){
      this.evidenceFooter.setText('Inspect at least three sources to compare reliability and relevance.');
      return;
    }
    if(this.sourceButton?.active)this.sourceButton.destroy();
    this.sourceButton=this.makeButton(640,603,265,42,'Use selected source',0x70a985,()=>this.presentClaim(),this.modal);
  }

  presentClaim() {
    this.modal?.destroy(true); this.modal=null;
    this.stage='verify';
    this.stageTitle.setText(`ROUND ${this.roundIndex+1} / 3 - VERIFY`);
    this.stageHint.setText(`Selected source: ${this.config.sources[this.selectedEvidence].title}`);
    this.openVerdict();
  }

  openVerdict(feedback='Choose whether the claim is true, false, or still unverified.',evidenceFeedback='') {
    const source=this.config.sources[this.selectedEvidence];
    const modal=this.beginModal('Classify the rumor',`Claim: ${this.config.rumor}  Selected: ${source?.title||'no source'}.`,`${this.timeLabelForScenario()}  |  VERIFICATION COSTS 1 AP`);
    if(source)this.addModalText(modal,120,282,`Reliability: ${source.reliability.toUpperCase()} - ${source.why}`,14,source.reliability==='high'?'#4e8e69':'#a76357',1000);
    if(this.actionPoints>0){
      [['TRUE',0xd98269],['FALSE',0x70a985],['UNVERIFIED',0x9588b8]].forEach(([label,color],i)=>this.makeButton(355+i*285,375,205,54,label,color,()=>this.classify(label),modal));
    } else {
      this.addModalText(modal,150,366,'No action points remain. This round is ending.',15,'#b06a58',980);
    }
    this.verdictFeedback=this.addModalText(modal,640,432,feedback,14,'#58746b',900).setOrigin(.5,0).setAlign('center');
    if(evidenceFeedback)this.addModalText(modal,640,472,evidenceFeedback,13,'#b06a58',900).setOrigin(.5,0).setAlign('center');
    if(this.verificationAttempts>0){
      this.makeButton(640,562,270,46,'Inspect another source (1 AP)',0x719b87,()=>this.reopenEvidence(),modal);
    }
  }

  classify(answer) {
    if(!this.spendActions(1,'classifying the claim'))return;
    this.verificationAttempts++;
    const reliable=this.config.sources[this.selectedEvidence]?.reliability==='high';
    const right=answer==='FALSE'&&reliable;
    if(right){
      this.verificationCorrect++;
      this.totalVerified++;
      this.bestEvidenceUsed=true;
      this.verified=true;
      this.actionButton?.destroy(); this.actionButton=null;
      this.stage='correct';
      this.stageTitle.setText(`ROUND ${this.roundIndex+1} / 3 - VERIFIED`);
      this.stageHint.setText('Rumor forwarding is stopped');
      this.openVerifiedFeedback();
      return;
    }
    this.timeLeft=Math.max(0,this.timeLeft-7);
    this.nextSpreadAt=this.s.time.now+2200;
    this.updateHud();
    if(!this.timeLeft){this.finishRound('timeout');return;}
    const reason=answer!=='FALSE'
      ? `The evidence says the rumor is false, not ${answer.toLowerCase()}. This decision costs 7 seconds.`
      : `Your label is right, but this ${this.config.sources[this.selectedEvidence].reliability}-reliability source cannot support it. Find the official report. 7 seconds lost.`;
    this.openVerdict('That decision did not verify the rumor. The spread accelerates after a weak or incorrect call.',reason);
    this.spreadEvent.paused=false;
  }

  reopenEvidence() {
    if(!this.spendActions(1,'reopening the investigation'))return;
    this.investigationCount++;
    this.stage='investigate';
    this.spreadEvent.paused=true;
    this.showEvidence();
  }

  openVerifiedFeedback() {
    const source=this.config.sources[this.selectedEvidence];
    const modal=this.beginModal('Verified: false',`The rumor is false. You used ${source.title}, a high-reliability source.`,`${this.timeLabelForScenario()}  |  VERIFIED WITH OFFICIAL EVIDENCE`);
    this.addModalText(modal,120,316,source.why,16,'#4e8e69',1000);
    this.addModalText(modal,120,380,'Next, choose a correction method. Official notices cost 2 AP; personal and trusted-neighbor corrections cost 1 AP each.',15,'#496a61',1000);
    this.makeButton(640,505,300,50,'Plan corrections',0x70a985,()=>this.enterCorrectionStage(),modal);
    this.setInstruction('The source is verified, but the rumor is still moving. Corrected neighbors can carry the correction through their links.');
  }

  enterCorrectionStage() {
    this.modal?.destroy(true); this.modal=null;
    this.stage='correct';
    this.spreadEvent.paused=false;
    this.stageTitle.setText(`ROUND ${this.roundIndex+1} / 3 - CORRECT`);
    this.stageHint.setText(`${this.actionPoints} action points remain`);
    this.actionButton?.destroy(); this.actionButton=null;
    this.addCorrectionButtons();
    const preferences={notice:'Trusts official notices',community:'Asks a trusted neighbor',direct:'Wants it explained directly'};
    this.statuses.forEach((status,index)=>{if(status==='affected')this.setBubble(index,preferences[PEOPLE[index].pref]);});
    this.setInstruction('Choose a method. Click an orange neighbor for a personal correction; a trusted neighbor can pass it along.');
    this.maybeFinishRound();
  }

  addCorrectionButtons() {
    if(this.methods.length)return;
    this.methods.push(this.makeButton(250,610,245,48,'Official notice  (2 AP)',METHOD.notice.color,()=>this.publishNotice()));
    this.methods.push(this.makeButton(640,610,250,48,'Trusted neighbor  (1 AP)',METHOD.community.color,()=>this.selectCorrection('community')));
    this.methods.push(this.makeButton(1030,610,270,48,'Direct explanation  (1 AP)',METHOD.direct.color,()=>this.selectCorrection('direct')));
  }

  selectCorrection(method) {
    this.selectedMethod=method;
    this.methods.forEach((button,index)=>{
      const methodKey=['notice','community','direct'][index], bg=button.getData('background'), w=button.width, h=button.height;
      bg.clear();
      bg.fillStyle(0x385c52,.18).fillRoundedRect(-w/2+1,-h/2+4,w,h,14);
      bg.fillStyle(methodKey===method?0x548f6c:METHOD[methodKey].color).fillRoundedRect(-w/2,-h/2,w,h,14);
      bg.fillStyle(0xffffff,.18).fillRoundedRect(-w/2+5,-h/2+4,w-10,15,10);
    });
    this.setInstruction(`${METHOD[method].label} selected. Click an affected neighbor who trusts this kind of message.`);
  }

  publishNotice() {
    if(this.officialUsed){this.setInstruction('The official notice has already been posted this round. Try a trusted neighbor or direct explanation.');return;}
    const receptive=this.statuses.map((status,index)=>status==='affected'&&PEOPLE[index].pref==='notice'?index:-1).filter(index=>index>=0);
    if(!receptive.length){this.setInstruction('No affected neighbor currently trusts an official notice. Save those 2 AP for another approach.');return;}
    if(!this.spendActions(2,'posting an official notice'))return;
    this.officialUsed=true;
    receptive.forEach(index=>this.applyCorrection(index,true));
    this.setInstruction(`Official notice reached ${receptive.length} cautious neighbor(s).`);
    this.updateHud(); this.maybeFinishRound();
  }

  onPersonClick(index) {
    if(this.gameOver||this.stage!=='correct'||this.statuses[index]!=='affected')return;
    if(!this.selectedMethod){this.setInstruction('Choose Trusted neighbor or Direct explanation first.');return;}
    if(!this.spendActions(1,'a personal correction'))return;
    const matches=PEOPLE[index].pref===this.selectedMethod;
    if(!matches){
      this.nextSpreadAt=this.s.time.now+1800;
      this.s.tweens.add({targets:this.s.people[index],x:this.s.people[index].x-5,duration:70,yoyo:true,repeat:3});
      this.setBubble(index,'Not from someone I trust.');
      this.setInstruction(`That correction missed ${PEOPLE[index].name}'s trust preference. Rumor forwarding speeds up; try another method.`);
      this.updateHud();return;
    }
    this.applyCorrection(index,false);
    this.shareCorrection(index,this.selectedMethod);
    this.updateHud(); this.maybeFinishRound();
  }

  applyCorrection(index,official) {
    if(this.statuses[index]!=='affected')return;
    this.statuses[index]='corrected';
    const person=this.s.people[index];
    this.s.drawOutfit(person.getData('outfit'),0x78b98f,0xadd8a4);
    this.statusBubbles.get(index)?.destroy();
    const badge=this.s.add.container(person.x,person.y-55).setDepth(18);
    badge.add([this.s.add.circle(0,0,14,0x79bd91).setStrokeStyle(2,0xf5fff0),this.s.add.text(0,-1,'✓',{fontFamily:'DM Sans',fontSize:'18px',fontStyle:'700',color:'#fff'}).setOrigin(.5)]);
    badge.setScale(.3).setAlpha(0);
    this.s.tweens.add({targets:badge,scale:1,alpha:1,y:person.y-77,duration:350,ease:'Back.Out',onComplete:()=>this.s.time.delayedCall(700,()=>badge.destroy())});
    this.s.tweens.add({targets:person,scale:1.18,duration:140,yoyo:true,ease:'Sine.easeOut'});
    if(official)this.showConnection(10,index,true);
    for(let i=0;i<6;i++){
      const spark=this.s.add.circle(person.x,person.y-18,3,[0xffd276,0x8cc89b,0xf7a288][i%3]).setDepth(19);
      this.s.tweens.add({targets:spark,x:spark.x+Phaser.Math.Between(-30,30),y:spark.y-Phaser.Math.Between(18,42),alpha:0,duration:500,onComplete:()=>spark.destroy()});
    }
  }

  shareCorrection(source,method) {
    const neighbors=NETWORK[source].filter(([index])=>this.statuses[index]==='affected')
      .sort((a,b)=>b[1]-a[1]);
    if(!neighbors.length)return;
    const targets=method==='community'?neighbors.slice(0,2):neighbors.slice(0,1);
    targets.forEach(([target],index)=>{
      this.showConnection(source,target,true);
      this.s.time.delayedCall(420+index*260,()=>{
        if(this.stage!=='correct'||this.statuses[target]!=='affected')return;
        this.applyCorrection(target,false);
        this.updateHud();
        this.setInstruction(`${PEOPLE[source].name}'s correction reached ${PEOPLE[target].name} through a trusted connection.`);
        this.maybeFinishRound();
      });
    });
  }

  maybeFinishRound() {
    if(this.stage==='correct'&&this.verified&&!this.statuses.includes('affected'))this.finishRound('contained');
  }

  finishRound(reason) {
    if(this.stage==='roundSummary'||this.stage==='campaignResults'||this.gameOver)return;
    this.apExhaustionEvent?.remove(); this.apExhaustionEvent=null;
    this.clockEvent?.remove(); this.spreadEvent?.remove();
    this.actionButton?.destroy(); this.actionButton=null;
    this.methods.forEach(button=>button.destroy()); this.methods=[];
    this.modal?.destroy(true); this.modal=null;
    const reached=this.statuses.filter(status=>status!=='clear').length;
    const corrected=this.statuses.filter(status=>status==='corrected').length;
    const misinformed=reached-corrected;
    const accuracy=this.verificationAttempts?this.verificationCorrect/this.verificationAttempts:0;
    const containment=reached?corrected/reached:0;
    const efficiency=this.actionPoints/this.initialActions;
    const score=Math.round(containment*55+accuracy*30+efficiency*15);
    const record={reached,corrected,misinformed,score,accuracy,reason,round:this.roundIndex+1};
    this.roundScores.push(record);
    this.totalRumorReach+=reached;
    this.totalCorrected+=corrected;
    this.totalAttempts+=this.verificationAttempts;
    this.totalActions+=this.initialActions;
    this.totalActionsLeft+=this.actionPoints;
    this.stage='roundSummary';
    this.stageTitle.setText(`ROUND ${this.roundIndex+1} RESULTS`);
    const summaryLine=reason==='contained'?'You stopped the active rumor chain.':reason==='ap'?'You used all available Action Points. Your choices have shaped the town.':'Some neighbors are still misinformed.';
    this.stageHint.setText(reason==='contained'?'Contained before time ran out':reason==='ap'?'Action points exhausted':'The round timer expired');
    const modal=this.beginModal(`Round ${this.roundIndex+1} summary`,summaryLine,`FICTIONAL ROUND  |  ${this.config.title.toUpperCase()}`);
    this.addModalText(modal,135,310,`Rumor reached   ${reached} / ${this.s.people.length}\nCorrected   ${corrected}\nStill misinformed   ${misinformed}\nVerification accuracy   ${this.verificationCorrect} / ${this.verificationAttempts}\nAction points remaining   ${this.actionPoints} / ${this.initialActions}`,17,'#496a61',570).setLineSpacing(12);
    const scoreDisk=this.s.add.circle(945,398,78,0xe4f1e2).setStrokeStyle(4,0x80b58d);
    const scoreNum=this.s.add.text(945,374,String(score),{fontFamily:'Fraunces, Georgia, serif',fontSize:'44px',fontStyle:'600',color:'#355b58'}).setOrigin(.5);
    const scoreLabel=this.s.add.text(945,418,'ROUND SCORE',{fontFamily:'DM Sans',fontSize:'11px',fontStyle:'700',letterSpacing:1,color:'#66877f'}).setOrigin(.5);
    modal.add([scoreDisk,scoreNum,scoreLabel]);
    const isLast=this.roundIndex===ROUNDS.length-1;
    this.makeButton(640,562,300,48,isLast?'View campaign results':`Continue to round ${this.roundIndex+2}`,0x70a985,()=>isLast?this.showCampaignResults():this.startRound(this.roundIndex+1),modal);
    this.updateHud();
    this.setInstruction(isLast?'One final report remains: your overall town recovery score.':'New fictional rumor, faster spread, fresh action points. The town is ready for the next round.');
  }

  showCampaignResults() {
    this.modal?.destroy(true); this.modal=null;
    this.stage='campaignResults'; this.gameOver=true;
    const accuracy=this.totalAttempts?this.totalVerified/this.totalAttempts:0;
    const containment=this.totalRumorReach?this.totalCorrected/this.totalRumorReach:0;
    const efficiency=this.totalActions?this.totalActionsLeft/this.totalActions:0;
    const score=Math.round(containment*55+accuracy*30+efficiency*15);
    const outcome=score>=85?'Town recovered':score>=65?'Recovery underway':'Rumors outpaced the response';
    const modal=this.beginModal(outcome,'Three fictional rumor rounds are complete. Your choices shaped how far each one traveled.','CAMPAIGN RESULTS');
    const scoreDisk=this.s.add.circle(235,394,82,0xe4f1e2).setStrokeStyle(4,0x80b58d);
    const scoreNum=this.s.add.text(235,370,String(score),{fontFamily:'Fraunces, Georgia, serif',fontSize:'48px',fontStyle:'600',color:'#355b58'}).setOrigin(.5);
    const scoreLabel=this.s.add.text(235,418,'RECOVERY SCORE',{fontFamily:'DM Sans',fontSize:'11px',fontStyle:'700',letterSpacing:1,color:'#66877f'}).setOrigin(.5);
    const roundLines=this.roundScores.map(row=>`Round ${row.round}  ${row.score} pts  |  reached ${row.reached}, corrected ${row.corrected}, still misinformed ${row.misinformed}`).join('\n');
    const finalLines=`Total rumor reach   ${this.totalRumorReach}\nSuccessfully corrected   ${this.totalCorrected}\nStill misinformed   ${this.totalRumorReach-this.totalCorrected}\nVerification accuracy   ${this.totalVerified} / ${this.totalAttempts}\nAction points conserved   ${this.totalActionsLeft} / ${this.totalActions}\n\n${roundLines}`;
    const summary=this.s.add.text(390,300,finalLines,{fontFamily:'DM Sans',fontSize:'15px',fontStyle:'600',color:'#496a61',lineSpacing:9,wordWrap:{width:700}});
    modal.add([scoreDisk,scoreNum,scoreLabel,summary]);
    this.makeButton(640,562,240,48,'Play campaign again',0x70a985,()=>this.s.scene.restart(),modal);
    this.setInstruction('A strong response checks the source, chooses the right messenger, and leaves room to act.');
  }
}
