function playCoinSound() {
  try {
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.1);
    g.gain.setValueAtTime(0.4, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    o.start(ctx.currentTime);
    o.stop(ctx.currentTime + 0.3);
  } catch(e) {}
}

function startBgMusic() {
  try {
    var bgCtx = new (window.AudioContext || window.webkitAudioContext)();
    var notes = [220,261,329,392,440,392,329,261];
    var i = 0;
    function playNote() {
      var o = bgCtx.createOscillator();
      var g = bgCtx.createGain();
      o.type = 'triangle';
      o.connect(g); g.connect(bgCtx.destination);
      o.frequency.value = notes[i % notes.length];
      g.gain.setValueAtTime(0.08, bgCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, bgCtx.currentTime + 0.25);
      o.start(); o.stop(bgCtx.currentTime + 0.25);
      i++;
      setTimeout(playNote, 300);
    }
    playNote();
  } catch(e) {}
}

// ===================== JUEGO =====================
var W = 800, H = 450;
var juego = new Phaser.Game(W, H, Phaser.CANVAS, 'bloque_juego');

// ========================= INICIO =========================
var estadoInicio = {
  preload: function() {
    juego.load.image('ciudad', 'IMG/ciudad.png');
  },
  create: function() {
    this.fondo = juego.add.tileSprite(0,0,W,H,'ciudad');

    var ovl = juego.add.graphics(0,0);
    ovl.beginFill(0x000000,0.55);
    ovl.drawRect(0,0,W,H);

    var titulo = juego.add.text(W/2, H*0.22, 'CIUDAD VELOZ', {
      font:'bold 54px Arial', fill:'#ffd700',
      stroke:'#000', strokeThickness:6
    });
    titulo.anchor.setTo(0.5);

    var btnBg = juego.add.graphics(0,0);
    btnBg.beginFill(0xffd700);
    btnBg.drawRoundedRect(W/2-90, H*0.65-25, 180, 50, 12);
    var btnTxt = juego.add.text(W/2, H*0.65+2, '▶  JUGAR', {
      font:'bold 26px Arial', fill:'#1a1a2e'
    });
    btnTxt.anchor.setTo(0.5);
    btnBg.inputEnabled = true;
    btnBg.input.useHandCursor = true;
    btnTxt.inputEnabled = true;
    btnTxt.input.useHandCursor = true;
    function startGame() {
      startBgMusic();
      juego.state.start('nivel1');
    }
    btnBg.events.onInputDown.add(startGame);
    btnTxt.events.onInputDown.add(startGame);

    this.spaceKey = juego.input.keyboard.addKey(Phaser.Keyboard.SPACEBAR);
    this.enterKey  = juego.input.keyboard.addKey(Phaser.Keyboard.ENTER);
  },
  update: function() {
    this.fondo.tilePosition.x -= 0.3;
    if (this.spaceKey.isDown || this.enterKey.isDown) {
      startBgMusic();
      juego.state.start('nivel1');
    }
  }
};

// ========================= NIVEL BASE =========================
function crearNivel(nivel, tiempoSeg, posicionesMonedas) {
  return {
    preload: function() {
      juego.load.image('ciudad',    'IMG/ciudad.png');
      juego.load.spritesheet('personaje', 'IMG/personaje.png', 384, 1024);
      juego.load.spritesheet('moneda',    'IMG/moneda5.png',   80,  80);
    },
    create: function() {
      juego.physics.startSystem(Phaser.Physics.ARCADE);

      this.fondo = juego.add.tileSprite(0,0,W,H,'ciudad');

      // Monedas
      this.monedas = juego.add.group();
      this.monedas.enableBody = true;

      for (var i = 0; i < posicionesMonedas.length; i++) {

        var m = this.monedas.create(
          posicionesMonedas[i].x,
          posicionesMonedas[i].y,
          'moneda'
        );

        m.anchor.setTo(0.5);
        m.scale.setTo(0.55);

        // Área REAL de colisión más pequeña
        m.body.setSize(15, 15, 32, 32);     
        m.animations.add('girar',[0,1,2,3,4],10,true);
        m.animations.play('girar');

        m.body.allowGravity = false;
      }

      // Personaje
      this.persona = juego.add.sprite(80, H - 10, 'personaje');
      this.persona.scale.setTo(0.13);
      this.persona.anchor.setTo(0.5, 1);
      this.persona.animations.add('derecha',  [1], 5, true);
      this.persona.animations.add('izquierda',[3], 5, true);
      this.persona.animations.add('arriba',   [0], 5, true);
      this.persona.animations.add('abajo',    [2], 5, true);
      this.persona.animations.play('derecha');
      juego.physics.arcade.enable(this.persona);
      this.persona.body.collideWorldBounds = true;
      this.persona.body.allowGravity = false;

      // Teclas
      this.cursors = juego.input.keyboard.createCursorKeys();

      // HUD
      this.tiempoRestante = tiempoSeg;
      this.txtTiempo = juego.add.text(10, 10, 'Tiempo: ' + tiempoSeg, {
        font:'bold 20px Arial', fill:'#fff', stroke:'#000', strokeThickness:3
      });
      this.monedasRecogidas = 0;
      this.txtMonedas = juego.add.text(W-10, 10, 'Monedas: 0/' + posicionesMonedas.length, {
        font:'bold 20px Arial', fill:'#ffd700', stroke:'#000', strokeThickness:3
      });
      this.txtMonedas.anchor.setTo(1,0);
      juego.add.text(W/2, 10, 'NIVEL ' + nivel, {
        font:'bold 22px Arial', fill:'#ffff00', stroke:'#000', strokeThickness:3
      }).anchor.setTo(0.5,0);

      this._timer = juego.time.events.loop(1000, this.tickTimer, this);
      this._totalMonedas = posicionesMonedas.length;
      this._nivel = nivel;
      this._gameOver = false;
    },
    tickTimer: function() {
      if (this._gameOver) return;
      this.tiempoRestante--;
      this.txtTiempo.text = 'Tiempo: ' + this.tiempoRestante;
      if (this.tiempoRestante <= 0) {
        this._gameOver = true;
        juego.state.start('gameover', true, false, {ganaste: false, nivel: this._nivel});
      }
    },
    update: function() {
      if (this._gameOver) return;
      this.fondo.tilePosition.x -= 1.5;
      var vel = 200;
      this.persona.body.velocity.setTo(0,0);
      var c = this.cursors;
      if      (c.right.isDown)  { this.persona.body.velocity.x =  vel; this.persona.animations.play('derecha'); }
      else if (c.left.isDown)   { this.persona.body.velocity.x = -vel; this.persona.animations.play('izquierda'); }
      else if (c.up.isDown)     { this.persona.body.velocity.y = -vel; this.persona.animations.play('arriba'); }
      else if (c.down.isDown)   { this.persona.body.velocity.y =  vel; this.persona.animations.play('abajo'); }
      juego.physics.arcade.overlap(this.persona, this.monedas, this.recogerMoneda, null, this);
    },
    recogerMoneda: function(persona, moneda) {
      moneda.kill();
      playCoinSound();
      this.monedasRecogidas++;
      this.txtMonedas.text = 'Monedas: ' + this.monedasRecogidas + '/' + this._totalMonedas;
      if (this.monedasRecogidas >= this._totalMonedas) {
        this._gameOver = true;
        juego.time.events.remove(this._timer);
        juego.state.start(this._nivel === 1 ? 'nivel2' : 'gameover', true, false,
          this._nivel === 1 ? undefined : {ganaste: true, nivel: this._nivel});
      }
    }
  };
}

// Posiciones monedas nivel 1 (cerca de la pista, alineadas)
var posN1 = [];
for (var i = 0; i < 10; i++) posN1.push({ x: 80 + i*74, y: H - 55 });

// Posiciones monedas nivel 2 (distribuidas cerca del suelo)
var posN2 = [
  {x:80,  y:H-55},  {x:160, y:H-110}, {x:260, y:H-55},
  {x:360, y:H-130}, {x:460, y:H-55},  {x:560, y:H-95},
  {x:660, y:H-55},  {x:720, y:H-140}, {x:780, y:H-55},
  {x:420, y:H-180}
];

// ========================= GAME OVER =========================
var estadoGameOver = {
  init: function(data) { this.data = data || {ganaste:false, nivel:1}; },
  preload: function() { juego.load.image('ciudad','IMG/ciudad.png'); },
  create: function() {
    this.fondo = juego.add.tileSprite(0,0,W,H,'ciudad');
    var ovl = juego.add.graphics(0,0);
    ovl.beginFill(0x000000,0.65);
    ovl.drawRect(0,0,W,H);

    var msg   = this.data.ganaste ? '¡FELICITACIONES!\n¡COMPLETASTE EL JUEGO!' : '¡TIEMPO AGOTADO!\nInténtalo de nuevo';
    var color = this.data.ganaste ? '#ffd700' : '#ff4444';
    juego.add.text(W/2, H*0.3, msg, {
      font:'bold 38px Arial', fill:color, stroke:'#000', strokeThickness:5, align:'center'
    }).anchor.setTo(0.5);

    var btnBg = juego.add.graphics(0,0);
    btnBg.beginFill(0xffd700);
    btnBg.drawRoundedRect(W/2-110, H*0.7-25, 220, 50, 12);
    var btnTxt = juego.add.text(W/2, H*0.7+2, '↩  VOLVER A JUGAR', {
      font:'bold 20px Arial', fill:'#1a1a2e'
    });
    btnTxt.anchor.setTo(0.5);
    btnBg.inputEnabled = true; btnBg.input.useHandCursor = true;
    btnTxt.inputEnabled = true; btnTxt.input.useHandCursor = true;
    function restart() { juego.state.start('inicio'); }
    btnBg.events.onInputDown.add(restart);
    btnTxt.events.onInputDown.add(restart);
  },
  update: function() { this.fondo.tilePosition.x -= 0.3; }
};

// ========================= REGISTRAR ESTADOS =========================
juego.state.add('inicio',   estadoInicio);
juego.state.add('nivel1',   crearNivel(1, 10, posN1));
juego.state.add('nivel2',   crearNivel(2, 20, posN2));
juego.state.add('gameover', estadoGameOver);
juego.state.start('inicio');
