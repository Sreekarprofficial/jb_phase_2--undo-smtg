import Phaser from 'phaser';
import GameFlow from './GameFlow.js';

const C = {
  sky: 0xccece4, hill: 0xb2dfcf, farHill: 0xa4d6c5,
  grass: 0x91c7a9, grassLight: 0xa8d4ad, road: 0xe8d6b9,
  roadEdge: 0xd9c5a7, ink: 0x355b58, cream: 0xfff6df,
};

export default class TownScene extends Phaser.Scene {
  constructor() { super('TownScene'); }

  create() {
    this.cameras.main.setBackgroundColor(C.sky);
    this.drawLandscape();
    this.drawRoads();
    this.drawPark();
    this.drawBuildings();
    this.drawDetails();
    this.createPeople();
    this.createBubbles();
    this.createAmbientMotion();
    this.startGame();
  }

  drawLandscape() {
    const g = this.add.graphics();
    g.fillStyle(C.farHill).fillEllipse(195, 343, 510, 190);
    g.fillStyle(C.hill).fillEllipse(1110, 345, 600, 225);
    g.fillStyle(C.grass).fillRect(0, 340, 1280, 380);
    g.fillStyle(C.grassLight).fillEllipse(650, 680, 1260, 420);
    // Soft cloud puffs
    [[175,188],[1020,170],[850,236]].forEach(([x,y], i) => {
      g.fillStyle(0xf5fff5, .68).fillEllipse(x,y,100 + (i%2)*24,25);
      g.fillEllipse(x-24,y+2,42,22).fillEllipse(x+20,y-5,40,28);
    });
    // Distant little rooftops
    this.house(85, 285, 105, 85, { wall: 0xf3c9a8, roof: 0xc97866, door: 0x8b6257, scale: .76, distant: true });
    this.house(1090, 265, 112, 92, { wall: 0xf4d99e, roof: 0xd18469, door: 0x8b6257, scale: .8, distant: true });
  }

  drawRoads() {
    const g = this.add.graphics();
    // Meandering crossroad and a small pedestrian lane
    g.lineStyle(92, C.roadEdge, 1).beginPath().moveTo(-45, 596).lineTo(220, 568).lineTo(475, 590).lineTo(744, 570).lineTo(1035, 604).lineTo(1325, 580).strokePath();
    g.lineStyle(82, C.road, 1).beginPath().moveTo(-45, 596).lineTo(220, 568).lineTo(475, 590).lineTo(744, 570).lineTo(1035, 604).lineTo(1325, 580).strokePath();
    g.lineStyle(58, C.roadEdge, 1).beginPath().moveTo(640, 360).lineTo(632, 463).lineTo(650, 566).strokePath();
    g.lineStyle(50, C.road, 1).beginPath().moveTo(640, 360).lineTo(632, 463).lineTo(650, 566).strokePath();
    // Road dots
    [155, 383, 830, 1080].forEach((x) => g.fillStyle(0xcdb99d,.65).fillCircle(x, 585 + (x%2)*8, 2));
  }

  drawPark() {
    const g = this.add.graphics();
    g.fillStyle(0x82bc99).fillEllipse(393, 455, 400, 208);
    g.fillStyle(0x9dceaa).fillEllipse(390, 440, 356, 174);
    g.fillStyle(0xe2d7b7).fillEllipse(390, 442, 176, 102);
    g.fillStyle(0xfff0cf).fillEllipse(390, 442, 142, 72);
    // central flower bed
    g.fillStyle(0xf4a58a).fillCircle(389,438,8).fillStyle(0xffd270).fillCircle(402,447,6).fillStyle(0x9c92c8).fillCircle(378,452,6);
  }

  drawBuildings() {
    this.house(182, 342, 156, 128, { wall: 0xffd3ab, roof: 0xd77e6c, door: 0x8e6259, trim: 0xfff0d4, label: 'BAKERY' });
    this.house(946, 342, 165, 130, { wall: 0xf3d58e, roof: 0x638c80, door: 0x627d72, trim: 0xfff5d9, label: 'POST' });
    this.house(478, 302, 118, 96, { wall: 0xd7c6e9, roof: 0x9584b3, door: 0x796e91, trim: 0xf7efff, scale: .88 });
    this.house(720, 305, 125, 100, { wall: 0xf1b7a8, roof: 0xcf796e, door: 0x885d61, trim: 0xffeee2, scale: .88 });
    this.tree(84, 451, .95); this.tree(1180, 456, 1.05);
    this.tree(300, 400, .53); this.tree(863, 409, .62);
  }

  house(x, y, w, h, opts) {
    const s = opts.scale || 1, root = this.add.container(x, y).setScale(s);
    const g = this.add.graphics();
    // soft ground shadow
    g.fillStyle(0x547e70,.13).fillEllipse(0, h+8, w+38, 18);
    g.fillStyle(opts.wall).fillRoundedRect(-w/2, 0, w, h, 8);
    g.fillStyle(opts.roof).fillPoints([{x:-w/2-12,y:8},{x:0,y:-h*.46},{x:w/2+12,y:8}], true);
    g.fillStyle(opts.trim || C.cream).fillRoundedRect(-w/2-5, 2, w+10, 10, 4);
    g.fillStyle(opts.door).fillRoundedRect(-13, h-48, 26, 48, {tl:7,tr:7,bl:0,br:0});
    g.fillStyle(0xfff3d7).fillRoundedRect(-w*.34, 30, 29, 32, 5).fillRoundedRect(w*.17, 30, 29, 32, 5);
    g.lineStyle(3, 0xffffff, .65).lineBetween(-w*.34+14,30,-w*.34+14,62).lineBetween(w*.17+14,30,w*.17+14,62);
    g.lineStyle(3, 0xffffff, .65).lineBetween(-w*.34,46,-w*.34+29,46).lineBetween(w*.17,46,w*.17+29,46);
    root.add(g);
    if (opts.label) {
      const sign = this.add.text(0, h*.68, opts.label, { fontFamily:'DM Sans, sans-serif', fontSize:'9px', fontStyle:'700', color:'#fff8e8', letterSpacing:2 }).setOrigin(.5);
      root.add(sign);
    }
    return root;
  }

  tree(x,y,s=1) {
    const g=this.add.graphics().setPosition(x,y).setScale(s);
    g.fillStyle(0x587d67,.18).fillEllipse(0,5,72,18);
    g.fillStyle(0x916f57).fillRoundedRect(-5,-52,10,57,4);
    g.fillStyle(0x6fae81).fillCircle(0,-67,31).fillCircle(-22,-52,22).fillCircle(23,-52,24);
    g.fillStyle(0x8bc497).fillCircle(-10,-77,17).fillCircle(17,-67,16);
    g.fillStyle(0xd4edb2).fillCircle(-12,-82,4).fillCircle(18,-69,4);
  }

  drawDetails() {
    const g=this.add.graphics();
    // park benches
    [[307,460],[469,466]].forEach(([x,y])=>{
      g.fillStyle(0x9c7158).fillRoundedRect(x-25,y,50,8,3).fillRoundedRect(x-24,y-11,48,7,3);
      g.fillStyle(0x765a4c).fillRect(x-19,y+7,4,13).fillRect(x+15,y+7,4,13);
    });
    // flower dots and stepping stones
    [[250,490],[278,472],[512,480],[535,456],[1000,502],[917,484],[745,492]].forEach(([x,y],i)=>{
      g.fillStyle([0xf1a18b,0xf5d275,0xa9a1d2][i%3]).fillCircle(x,y,3.5);
      g.fillStyle(0xfff1d8).fillCircle(x+4,y-3,2);
    });
    // little lamp posts
    [548, 742].forEach((x)=>{
      g.fillStyle(0x789189).fillRoundedRect(x-2,480,4,71,2).fillCircle(x,477,8);
      g.fillStyle(0xfff0bd,.8).fillCircle(x,477,4);
    });
  }

  person(x,y,body,accent,kind=0) {
    const c=this.add.container(x,y);
    const g=this.add.graphics();
    g.fillStyle(0x4c7369,.17).fillEllipse(0,22,38,10);
    // legs and shoes
    g.fillStyle(0x566d72).fillRoundedRect(-8,4,7,18,3).fillRoundedRect(2,4,7,18,3);
    g.fillStyle(0xfff0d9).fillRoundedRect(-11,17,12,6,3).fillRoundedRect(1,17,12,6,3);
    // Head and hair stay separate so the outfit can change when corrected.
    g.fillStyle([0xf1c39d,0xdba581,0xf5d0ab,0xc98d74][kind%4]).fillCircle(0,-29,15);
    g.fillStyle([0x73564b,0x514a45,0x795742,0x493e41][kind%4]).fillEllipse(0,-38,31,13);
    // expressive eyes and smile
    g.fillStyle(C.ink).fillCircle(-5,-29,1.5).fillCircle(5,-29,1.5);
    g.lineStyle(1.5,0x9c5f5b,1).beginPath().arc(0,-25,4,0.25,Math.PI-.25,false).strokePath();
    const outfit=this.add.graphics();
    this.drawOutfit(outfit, body, accent);
    c.add([g,outfit]);
    c.setSize(54,70);
    c.setData('outfit',outfit);
    c.setData('palette',{body,accent});
    return c;
  }

  drawOutfit(outfit, body, accent) {
    outfit.clear();
    outfit.fillStyle(body).fillRoundedRect(-15,-17,30,28,11);
    outfit.fillStyle(accent).fillRoundedRect(-18,-10,7,18,4).fillRoundedRect(11,-10,7,18,4);
    outfit.fillStyle(0xffffff,.45).fillRoundedRect(-4,-12,3,13,2);
  }

  createPeople() {
    const palette=[[0x7eabc0,0xf3cc77],[0xe78f79,0xf2d284],[0x8fba8e,0x688e80],[0xb19ac9,0xecd18a],[0xe4ad70,0x769a9b],[0x82aeb1,0xd78c73]];
    const specs=[[352,428],[438,458],[582,487],[674,465],[790,434],[892,480],[1018,465],[244,506],[556,550],[832,546]];
    this.people=specs.map(([x,y],i)=>this.person(x,y,palette[i%palette.length][0],palette[i%palette.length][1],i));
    this.people.forEach((p,i)=>{
      this.tweens.add({targets:p,y:p.y-4,duration:1100+(i%3)*260,yoyo:true,repeat:-1,ease:'Sine.easeInOut',delay:i*100});
      this.tweens.add({targets:p,angle:i%2?2:-2,duration:1700+(i%4)*120,yoyo:true,repeat:-1,ease:'Sine.easeInOut',delay:i*80});
    });
  }

  createBubbles() {
    const phrases=['good morning!','heard the news?','fresh from the oven','nice day, huh?'];
    const points=[[352,372],[790,375],[244,454],[1018,409]];
    this.bubbles=points.map(([x,y],i)=>{
      const c=this.add.container(x,y);
      const bg=this.add.graphics();
      const widths=[116,112,138,116], w=widths[i];
      bg.fillStyle(0xffffff,.94).fillRoundedRect(-w/2,-16,w,33,14);
      bg.fillPoints([{x:-6,y:14},{x:1,y:23},{x:8,y:14}],true);
      bg.fillStyle(i===1?0xef9a78:0x93bfa5).fillCircle(-w/2+12,0,3);
      c.add(bg);
      c.add(this.add.text(5,0,phrases[i],{fontFamily:'DM Sans, sans-serif',fontSize:'10px',fontStyle:'600',color:'#45645d'}).setOrigin(.5));
      c.setAlpha(0);
      this.tweens.add({targets:c,alpha:1,duration:550,delay:800+i*550,ease:'Sine.easeOut'});
      this.tweens.add({targets:c,y:y-5,duration:1550+i*170,yoyo:true,repeat:-1,delay:i*260,ease:'Sine.easeInOut'});
      return c;
    });
  }

  startGame() { this.flow = new GameFlow(this); }

  createAmbientMotion() {
    // A few slow drifting pollen specks catch the light over the green.
    for(let i=0;i<12;i++){
      const x=30+i*107, y=370+(i*67)%260;
      const dot=this.add.circle(x,y,2,[0xfff1c5,0xf7bca3,0xffffff][i%3],.72);
      this.tweens.add({targets:dot,x:x+Phaser.Math.Between(-16,16),y:y-18,duration:2600+Phaser.Math.Between(0,1600),yoyo:true,repeat:-1,delay:i*180,ease:'Sine.easeInOut'});
    }
  }
}
