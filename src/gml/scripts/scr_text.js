/**
 * Deltarune Chapter 2 `scr_text(msc)` dialogue & choice script.
 * 1:1 port of gml_GlobalScript_scr_text.gml (cases 600, 601, 1173, 1174).
 */

import { global } from '../globals.js';
import { snd_play } from './gml_helpers.js';
import { msgnextloc, msgsetloc, stringsetloc } from './scr_lang.js';
import { scr_keyitemget } from './scr_keyiteminfo.js';
import { scr_speaker } from './scr_texttype.js';

export function scr_text(msc = global.msc) {
  const caseId = Number(msc);
  if (!Array.isArray(global.choicemsg)) {
    global.choicemsg = ['Yes', 'No', ' ', ' '];
  }
  if (!Array.isArray(global.msg)) {
    global.msg = new Array(100).fill(' ');
  }

  switch (caseId) {
    case 600:
      global.choicemsg[0] = stringsetloc(' #Yes', 'scr_text_slash_scr_text_gml_3202_0');
      global.choicemsg[1] = stringsetloc(' #No', 'scr_text_slash_scr_text_gml_3205_0');
      global.choicemsg[2] = stringsetloc(' ', 'scr_text_slash_scr_text_gml_3206_0_b');
      global.choicemsg[3] = stringsetloc(' ', 'scr_text_slash_scr_text_gml_3207_0_b');
      global.msg[0] = stringsetloc('* (Well^1, there is a man here.)/', 'scr_text_slash_scr_text_gml_3206_0');
      global.msg[1] = stringsetloc('* (He offered you something.)/', 'scr_text_slash_scr_text_gml_3207_0');
      global.msg[2] = stringsetloc('\\C2 ', 'scr_text_slash_scr_text_gml_3210_0');
      break;

    case 601:
      global.flag[910] = 2;
      if (global.choice === 0) {
        global.msg[0] = stringsetloc('* (You received an Egg.)/%', 'scr_text_slash_scr_text_gml_3215_0');
        snd_play('snd_egg');
        scr_keyitemget(2, global);
      } else {
        global.msg[0] = stringsetloc("* (Then he needn't be here.)/%", 'scr_text_slash_scr_text_gml_3221_0');
      }
      break;

    case 1173:
      global.choicemsg[0] = stringsetloc('#Yes', 'scr_text_slash_scr_text_gml_6531_0');
      global.choicemsg[1] = stringsetloc('#No', 'scr_text_slash_scr_text_gml_6532_0');
      global.choicemsg[2] = stringsetloc(' ', 'scr_text_slash_scr_text_gml_6533_0');
      global.choicemsg[3] = stringsetloc(' ', 'scr_text_slash_scr_text_gml_6534_0');
      scr_speaker('no_name');
      msgsetloc(0, '* Well^1, there is a man here./', 'scr_text_slash_scr_text_gml_6537_0');
      msgnextloc('* He might be happy to see you./', 'scr_text_slash_scr_text_gml_6538_0');
      msgnextloc('* What do you think?/', 'scr_text_slash_scr_text_gml_6539_0');
      msgnextloc('\\C2 ', 'scr_text_slash_scr_text_gml_6540_0');
      break;

    case 1174:
      global.flag[917] = 3;
      if (global.choice === 0) {
        global.flag[918] = 1;
        scr_speaker('no_name');
        msgsetloc(0, '* You got the Egg./%', 'scr_text_slash_scr_text_gml_6548_0');
        snd_play('snd_egg');
        scr_keyitemget(2, global);
      }
      if (global.choice === 1) {
        scr_speaker('no_name');
        msgsetloc(0, '* Well^1, there was not a man here./%', 'scr_text_slash_scr_text_gml_6556_0');
      }
      break;

    default:
      break;
  }
}

global.scr_text = scr_text;

export default scr_text;
