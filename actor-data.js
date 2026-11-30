'use strict';

const actorCels = {
  "bun": {
    "idle": [
      321,
      248,
      162,
      244
    ],
    "gait": [
      329,
      251,
      165,
      247
    ],
    "act": [
      327,
      248,
      158,
      244
    ]
  },
  "grandma": {
    "idle": [
      186,
      247,
      79,
      243
    ],
    "gait": [
      186,
      248,
      79,
      244
    ],
    "act": [
      186,
      247,
      79,
      243
    ]
  },
  "grandpa": {
    "idle": [
      175,
      247,
      99,
      243
    ],
    "gait": [
      175,
      248,
      99,
      244
    ],
    "act": [
      177,
      247,
      100,
      243
    ]
  },
  "hare": {
    "idle": [
      129,
      248,
      72,
      244
    ],
    "gait": [
      130,
      249,
      73,
      245
    ],
    "act": [
      130,
      248,
      73,
      244
    ]
  },
  "wolf": {
    "idle": [
      181,
      246,
      102,
      242
    ],
    "gait": [
      185,
      246,
      102,
      242
    ],
    "act": [
      185,
      246,
      106,
      242
    ]
  },
  "bear": {
    "idle": [
      167,
      247,
      94,
      243
    ],
    "gait": [
      172,
      247,
      96,
      243
    ],
    "act": [
      166,
      247,
      94,
      243
    ]
  },
  "fox": {
    "idle": [
      199,
      248,
      86,
      243
    ],
    "gait": [
      208,
      248,
      86,
      243
    ],
    "act": [
      200,
      248,
      86,
      243
    ]
  }
};

function actorAssets(who) {
  return Object.keys(actorCels[who]).map(mode => 'actor-' + who + '-' + mode);
}

// x and footY are the actor's ground anchor; height is its neutral height.
// Each loop was sampled on the matching rig in the Godot film.
function drawActor(ctx, images, who, mode, timeSeconds, x, footY, height, flip = false) {
  const pose = mode === 'walk' ? 'gait' : mode;
  const actor = actorCels[who];
  const cycle = actor && actor[pose] ? pose : 'idle';
  const sheet = images['actor-' + who + '-' + cycle];
  if (!actor || !sheet || !height) return;
  const [width, cellHeight, originX, originY] = actor[cycle];
  const fps = cycle === 'idle' ? 12 : 18;
  const frame = (Math.floor(timeSeconds * fps) % 24 + 24) % 24;
  const ratio = height / 240;
  ctx.save();
  ctx.translate(x, footY);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(sheet, frame % 5 * width, Math.floor(frame / 5) * cellHeight, width, cellHeight,
    -originX * ratio, -originY * ratio, width * ratio, cellHeight * ratio);
  ctx.restore();
}
