// Paint both ends in pitch coordinates so the wicket, crease and wear share a centreline.
export function paintPitch(g, w, h, px, far, pop) {
  const y = (s) => (far - s) * px;
  const width = 3.05 * px, left = (w - width) / 2;
  g.fillStyle = '#baa580';
  g.fillRect(left, 0, width, h);
  g.save();
  g.beginPath();
  g.rect(left, 0, width, h);
  g.clip();
  let seed = 713;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 17000; i++) {
    g.fillStyle = i % 3 ? 'rgba(91,70,43,.12)' : 'rgba(238,220,175,.24)';
    g.fillRect(left + random()*width, random()*h, 1 + random()*2, 1 + random()*4);
  }
  for (const [crease, direction] of [[pop, 1], [pop + 20.12 - 2.44, -1]]) {
    // Footmarks on either side of the line of delivery.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 180; i++) {
        const x = w/2 + px*(side*.58 + (random()+random()-1)*.64);
        const cy = y(crease + direction*((random()+random()-1)*1.15));
        g.fillStyle = 'rgba(105,78,49,.12)';
        g.beginPath();
        g.ellipse(x, cy, 1+random()*3, 2+random()*6, side*.28, 0, Math.PI*2);
        g.fill();
      }
    }
  }
  g.restore();
  const line = .05 * px;
  g.fillStyle = '#eee8d7';
  for (const [crease, direction] of [[pop, 1], [pop + 20.12 - 2.44, -1]]) {
    g.fillRect(w/2-1.83*px, y(crease)-line/2, 3.66*px, line);
    g.fillRect(w/2-1.32*px, y(crease-direction*1.22)-line/2, 2.64*px, line);
    for (const side of [-1, 1]) {
      g.fillRect(w/2+side*1.32*px-line/2, y(crease+(direction<0 ? 2.44 : 0)), line, 2.44*px);
    }
  }
}

export function paintGrass(g, w, h) {
  const stripes = g.createLinearGradient(0, 0, w, 0);
  for (const [stop, color] of [[0,'#456b44'],[.05,'#4b7047'],[.47,'#4b7047'],[.54,'#426641'],[.96,'#426641'],[1,'#456b44']]) {
    stripes.addColorStop(stop, color);
  }
  g.fillStyle = stripes;
  g.fillRect(0, 0, w, h);
  for (let i=0; i<11000; i++) {
    g.fillStyle = i%2 ? 'rgba(188,195,118,.11)' : 'rgba(22,45,27,.16)';
    g.fillRect(Math.random()*w, Math.random()*h, 1, 1+Math.random()*3);
  }
}
