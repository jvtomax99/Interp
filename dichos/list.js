/* The Dichos lists: DICHOS (20 Spanish sayings patients use) and
   DOCTOR_IDIOMS (English idioms clinicians use, further down). The Dichos
   screen (features/dichos.js) and global search read both by name. Loaded by a plain
   <script src> just before index.html's own script. Plain data only: no
   code, and no names from index.html. docs/features/dichos.md. */

/* ---------- Dichos (sayings a patient might use) ----------
 *
 * The first 20 are the ones in the TikTok a teammate sent on 2026-11-30
 * (@gringlesfacil, "Dichos en español, phrases in English"). The video pairs
 * each with an English saying. Most pairings hold; some don't, and in a
 * session a wrong pairing changes what the patient said. "Ojos que no ven,
 * corazón que no siente" said about test results means "I'd rather not
 * know". "Out of sight, out of mind", the video's pairing, means "I'll
 * forget". So every entry carries the meaning first and grades the match.
 *
 * Fields:
 *   id        stable key
 *   es        the dicho as a patient says it
 *   means     what it actually means, in plain English
 *   say       the rendering to use: the English saying when one matches,
 *             otherwise a plain sentence with the same meaning
 *   en        the nearest English saying ('' when there is none)
 *   match     'same'  the English saying means the same
 *             'close' near, with a difference worth knowing (careful says it)
 *             'trap'  the usual English pairing means something else
 *             'none'  no English saying fits: say what it means
 *   trap      the tempting wrong English saying, when there is one
 *   alsoOk    other renderings that also keep the meaning
 *   careful   why the match is loose, or what to watch for
 *   register  'neutral' | 'crude'
 *   heard     a line the way a patient might say it in clinic
 *   heardEn   that line rendered
 *   kin       ids of entries close enough in meaning that the drill must not
 *             offer one as a wrong answer to the other
 *   rae       DLE entries (dle.rae.es/<word>) that back the meaning
 *   esChecked false until a staff interpreter has checked the entry; the card
 *             says so while it is false
 *
 * The clinic lines and renderings were written for this list and are
 * unchecked. No patient details: every line is invented.
 */
const DICHOS = [
  {
    id:'ojos-que-no-ven', es:'Ojos que no ven, corazón que no siente.',
    means:'What you don’t know can’t upset you.',
    say:'What you don’t know can’t hurt you.', en:'What you don’t know can’t hurt you.',
    match:'trap', trap:'Out of sight, out of mind.', alsoOk:['Ignorance is bliss.'],
    careful:'“Out of sight, out of mind” means you forget what isn’t in front of you. The Spanish means you don’t suffer over what you don’t know. Said about results, it means the patient would rather not be told.',
    register:'neutral',
    heard:'No me diga los resultados todavía, doctor. Ojos que no ven, corazón que no siente.',
    heardEn:'Don’t tell me the results yet, doctor. What I don’t know can’t hurt me.',
    esChecked:false
  },
  {
    id:'meando-fuera-del-tiesto', es:'Estás meando fuera del tiesto.',
    means:'What you’re saying has nothing to do with the matter.',
    say:'That’s got nothing to do with it.', en:'', alsoOk:['That’s beside the point.'],
    match:'trap', trap:'You’re barking up the wrong tree.',
    careful:'The RAE defines it as getting off the subject, saying something that doesn’t apply. “Barking up the wrong tree” means chasing or blaming the wrong person or thing. It is crude (mear is to piss) and English has no saying as crude, so render the meaning with the same edge, in your words and tone. No politer, and no coarser than the speaker.',
    register:'crude', rae:['tiesto'],
    heard:'Mija, estás meando fuera del tiesto: estamos hablando de la operación, no del seguro.',
    heardEn:'Honey, that’s got nothing to do with it: we’re talking about the surgery, not the insurance.',
    esChecked:false
  },
  {
    id:'el-habito', es:'El hábito no hace al monje.',
    means:'Looking the part, in clothes or a uniform, doesn’t make someone what they seem.',
    say:'Clothes don’t make the man.', en:'Clothes don’t make the man.',
    match:'close', alsoOk:['Don’t judge a book by its cover.'],
    careful:'“Don’t judge a book by its cover” (the video’s pick) also works, but it warns against judging; the Spanish usually points at someone who looks the part and isn’t.',
    register:'neutral',
    heard:'Ese señor tiene bata blanca, pero no es médico. El hábito no hace al monje.',
    heardEn:'That man has a white coat, but he’s not a doctor. Clothes don’t make the man.',
    esChecked:false
  },
  {
    id:'cria-cuervos', es:'Cría cuervos y te sacarán los ojos.',
    means:'The people you raise or help can turn on you.',
    say:'You raise them, and this is how they repay you.', en:'Don’t bite the hand that feeds you.',
    match:'close',
    careful:'“Don’t bite the hand that feeds you” (the video’s pick) is said to the ungrateful one. The Spanish is the helper’s complaint about them. When a parent says it about a child, a plain line keeps the hurt.',
    register:'neutral',
    heard:'Le di todo a mi hijo y ahora ni me visita. Cría cuervos y te sacarán los ojos.',
    heardEn:'I gave my son everything and now he doesn’t even visit me. You raise them, and this is how they repay you.',
    esChecked:false
  },
  {
    id:'mas-sabe-el-diablo', es:'Más sabe el diablo por viejo que por diablo.',
    means:'Experience teaches more than cleverness.',
    say:'With age comes wisdom.', en:'With age comes wisdom.',
    match:'close',
    careful:'Right in meaning, but the English is a plain statement and the Spanish has a wink. Often said by an older patient about themselves.',
    register:'neutral',
    heard:'Yo sabía que esa tos no era normal. Más sabe el diablo por viejo que por diablo.',
    heardEn:'I knew that cough wasn’t normal. With age comes wisdom.',
    esChecked:false
  },
  {
    id:'solomo', es:'Cuando no hay solomo, de todo como.',
    means:'When the best isn’t there, I’ll take whatever there is.',
    say:'Beggars can’t be choosers.', en:'Beggars can’t be choosers.',
    match:'close', kin:['a-falta-de-pan'],
    careful:'Solomo is a cut of meat. If the patient’s wording is new to you, ask. The Spanish is lighter than the English, often a joke about food.',
    register:'neutral',
    heard:'No había gelatina de fresa, así que me comí la de limón. Cuando no hay solomo, de todo como.',
    heardEn:'There was no strawberry Jell-O, so I ate the lemon one. Beggars can’t be choosers.',
    esChecked:false
  },
  {
    id:'boca-cerrada', es:'En boca cerrada no entran moscas.',
    means:'Sometimes it’s wiser to say nothing.',
    say:'Sometimes it’s better to keep your mouth shut.', en:'',
    match:'none',
    careful:'No English saying matches. “Silence is golden” is near but softer. The video gives a plain sentence here, which is the right call.',
    register:'neutral',
    heard:'Mejor no le digo nada a mi esposo todavía. En boca cerrada no entran moscas.',
    heardEn:'I’d better not tell my husband anything yet. Sometimes it’s better to keep your mouth shut.',
    esChecked:false
  },
  {
    id:'a-falta-de-pan', es:'A falta de pan, tortillas.',
    means:'When you don’t have what you want, you use what there is.',
    say:'Make do with what you have.', en:'',
    match:'none', kin:['solomo'],
    careful:'No English saying matches; the video’s plain line is a good rendering. “Beggars can’t be choosers” is near but harsher.',
    register:'neutral',
    heard:'No tenía el inhalador nuevo, así que usé el viejo. A falta de pan, tortillas.',
    heardEn:'I didn’t have the new inhaler, so I used the old one. I made do with what I had.',
    esChecked:false
  },
  {
    id:'lo-barato', es:'Lo barato sale caro.',
    means:'The cheap choice ends up costing more.',
    say:'You get what you pay for.', en:'You get what you pay for.',
    match:'same',
    register:'neutral',
    heard:'Compré las pastillas más baratas por internet, pero lo barato sale caro: no me hicieron nada.',
    heardEn:'I bought the cheapest pills online, but you get what you pay for: they didn’t do anything.',
    esChecked:false
  },
  {
    id:'rio-suena', es:'Cuando el río suena, piedras lleva.',
    means:'When people talk about something, there’s usually some truth to it.',
    say:'Where there’s smoke, there’s fire.', en:'Where there’s smoke, there’s fire.',
    match:'same',
    register:'neutral',
    heard:'Dicen que esa medicina daña el hígado. Cuando el río suena, piedras lleva.',
    heardEn:'People say that medicine damages the liver. Where there’s smoke, there’s fire.',
    esChecked:false
  },
  {
    id:'la-practica', es:'La práctica hace al maestro.',
    means:'You get good at something by doing it again and again.',
    say:'Practice makes perfect.', en:'Practice makes perfect.',
    match:'same',
    register:'neutral',
    heard:'Al principio me costaba ponerme la insulina, pero la práctica hace al maestro.',
    heardEn:'At first it was hard to give myself insulin, but practice makes perfect.',
    esChecked:false
  },
  {
    id:'dime-con-quien', es:'Dime con quién andas y te diré quién eres.',
    means:'You become like, and are judged by, the people you spend time with.',
    say:'You are the company you keep.', en:'You are the company you keep.',
    match:'same', alsoOk:['Birds of a feather flock together.'],
    register:'neutral',
    heard:'Mi hijo empezó a fumar por sus amigos. Dime con quién andas y te diré quién eres.',
    heardEn:'My son started smoking because of his friends. You are the company you keep.',
    esChecked:false
  },
  {
    id:'no-hay-mal', es:'No hay mal que por bien no venga.',
    means:'Something good can come out of something bad.',
    say:'Every cloud has a silver lining.', en:'Every cloud has a silver lining.',
    match:'same', alsoOk:['It was a blessing in disguise.'],
    register:'neutral',
    heard:'Me caí y así me encontraron el tumor a tiempo. No hay mal que por bien no venga.',
    heardEn:'I fell, and that’s how they found the tumor in time. Every cloud has a silver lining.',
    esChecked:false
  },
  {
    id:'de-tal-palo', es:'De tal palo, tal astilla.',
    means:'Children take after their parents.',
    say:'The apple doesn’t fall far from the tree.', en:'The apple doesn’t fall far from the tree.',
    match:'same', alsoOk:['Like father, like son.', 'Like mother, like daughter.'],
    careful:'“Like father, like son” names a father and a son. For a mother and daughter, use “like mother, like daughter” or the apple.',
    register:'neutral',
    heard:'Mi hija también es diabética, igual que yo. De tal palo, tal astilla.',
    heardEn:'My daughter is diabetic too, just like me. The apple doesn’t fall far from the tree.',
    esChecked:false
  },
  {
    id:'el-que-busca', es:'El que busca, encuentra.',
    means:'If you keep looking, you find what you need.',
    say:'Seek and you shall find.', en:'Seek and you shall find.',
    match:'same',
    register:'neutral',
    heard:'Fui a tres doctores hasta que uno me escuchó. El que busca, encuentra.',
    heardEn:'I went to three doctors until one listened to me. Seek and you shall find.',
    esChecked:false
  },
  {
    id:'donde-hubo-fuego', es:'Donde hubo fuego, cenizas quedan.',
    means:'Feelings for a former partner never fully go away.',
    say:'Old flames die hard.', en:'Old flames die hard.',
    match:'same', alsoOk:['An old flame never dies.'],
    careful:'It is about old love, almost always an ex.',
    register:'neutral',
    heard:'Mi exesposo me trajo hoy al hospital. Donde hubo fuego, cenizas quedan.',
    heardEn:'My ex-husband brought me to the hospital today. Old flames die hard.',
    esChecked:false
  },
  {
    id:'camaron', es:'Camarón que se duerme, se lo lleva la corriente.',
    means:'If you don’t act in time, you miss your chance.',
    say:'You snooze, you lose.', en:'You snooze, you lose.',
    match:'same',
    register:'neutral',
    heard:'Yo quería la cita del lunes, pero se la dieron a otro. Camarón que se duerme, se lo lleva la corriente.',
    heardEn:'I wanted the Monday appointment, but they gave it to someone else. You snooze, you lose.',
    esChecked:false
  },
  {
    id:'vayas-donde-vayas', es:'Vayas donde vayas, llevas contigo la persona que eres.',
    means:'Moving somewhere new doesn’t change who you are or your problems.',
    say:'Wherever you go, there you are.', en:'Wherever you go, there you are.',
    match:'same',
    register:'neutral',
    heard:'Me mudé para dejar de beber, pero vayas donde vayas, llevas contigo la persona que eres.',
    heardEn:'I moved to stop drinking, but wherever you go, there you are.',
    esChecked:false
  },
  {
    id:'cada-quien-cosecha', es:'Cada quien cosecha lo que siembra.',
    means:'What you do comes back to you, good or bad.',
    say:'You reap what you sow.', en:'You reap what you sow.',
    match:'same',
    register:'neutral',
    heard:'Fumé cuarenta años y ahora mire mis pulmones. Cada quien cosecha lo que siembra.',
    heardEn:'I smoked for forty years and now look at my lungs. You reap what you sow.',
    esChecked:false
  },
  {
    id:'del-dicho-al-hecho', es:'Del dicho al hecho hay mucho trecho.',
    means:'Saying you’ll do something is much easier than doing it.',
    say:'Easier said than done.', en:'Easier said than done.',
    match:'same',
    register:'neutral',
    heard:'El doctor dice que baje de peso, pero del dicho al hecho hay mucho trecho.',
    heardEn:'The doctor says to lose weight, but that’s easier said than done.',
    esChecked:false
  },
];

/* ---------- Doctors' idioms (English idioms clinicians say to patients) ----------
 *
 * Added 2026-11-30. Clinicians are told to avoid idioms with an interpreter
 * (AAFP, "Appropriate Use of Medical Interpreters", 2014) and use them all
 * day anyway. Rendered word for word they confuse or alarm a patient: "hang
 * in there" as "cuélguese ahí" reads as hanging yourself, and "rule out a
 * clot" as "eliminar un coágulo" tells the patient they have one.
 *
 * Fields, as DICHOS but the other way round:
 *   id, en      the idiom as the clinician says it
 *   means       what it actually means, in plain English
 *   say         the Spanish to use
 *   alsoOk      other Spanish that also keeps the meaning
 *   trap        the word-for-word (or near) Spanish that misleads ('' if the
 *               literal works)
 *   careful     why, or what to watch for
 *   group       'outlook' | 'wait' | 'plain' | 'comfort'
 *   register    'neutral'
 *   heard       a line the way a clinician might say it
 *   heardEs     that line rendered
 *   mark        the words to pick out in the line, when it doesn't hold the
 *               whole idiom
 *   esChecked   false until a staff interpreter has checked the Spanish
 *
 * Spanish is in usted and avoids gendered endings where it can, so it fits
 * any patient. Every line is invented and unchecked.
 */
const DOCTOR_IDIOMS = [
  {
    id:'out-of-the-woods', en:'We’re not out of the woods yet.',
    means:'The danger hasn’t passed; things could still get worse.',
    say:'Todavía no está fuera de peligro.', alsoOk:['Todavía no ha pasado el peligro.'],
    trap:'Todavía no hemos salido del bosque.',
    careful:'Clinicians say “we” and mean the patient. Keep clear who is still in danger.',
    group:'outlook', register:'neutral',
    heard:'Her fever is down, but we’re not out of the woods yet.',
    heardEs:'Le bajó la fiebre, pero todavía no está fuera de peligro.',
    esChecked:false
  },
  {
    id:'touch-and-go', en:'It’s touch and go.',
    mark:'touch and go',
    means:'The outcome is very uncertain and could go either way, often life or death.',
    say:'Es muy incierto; puede salir bien o mal.', alsoOk:['Es crítico; no sabemos cómo va a salir.'],
    trap:'Es tocar y irse.',
    careful:'Usually about survival. “Delicado” or “grave” says serious, but not that it could go either way: keep the uncertainty.',
    group:'outlook', register:'neutral',
    heard:'The next 24 hours are touch and go.',
    heardEs:'Las próximas 24 horas son críticas; puede salir bien o mal.',
    esChecked:false
  },
  {
    id:'long-shot', en:'It’s a long shot.',
    mark:'a long shot',
    means:'It’s unlikely to work.',
    say:'Hay pocas probabilidades de que funcione.',
    trap:'Es un tiro largo.',
    careful:'It says unlikely, not impossible. If the clinician adds that it’s worth trying, render that too; don’t add it yourself.',
    group:'outlook', register:'neutral',
    heard:'This medication is a long shot, but we’d like to try it.',
    heardEs:'Hay pocas probabilidades de que este medicamento funcione, pero nos gustaría probarlo.',
    esChecked:false
  },
  {
    id:'on-the-mend', en:'You’re on the mend.',
    means:'You’re getting better.',
    say:'Se está recuperando.',
    trap:'Está en el arreglo.',
    group:'outlook', register:'neutral',
    heard:'Your numbers look good. You’re on the mend.',
    heardEs:'Sus resultados se ven bien. Se está recuperando.',
    esChecked:false
  },
  {
    id:'turned-the-corner', en:'He’s turned the corner.',
    means:'The worst is over and he’s starting to improve.',
    say:'Ya pasó lo peor y está mejorando.',
    trap:'Ya dobló la esquina.',
    group:'outlook', register:'neutral',
    heard:'Since the new antibiotic, he’s turned the corner.',
    heardEs:'Desde que empezó el nuevo antibiótico, ya pasó lo peor y está mejorando.',
    esChecked:false
  },
  {
    id:'back-on-your-feet', en:'We’ll have you back on your feet in no time.',
    means:'You’ll recover and get back to normal soon.',
    say:'Pronto se va a recuperar.', alsoOk:['Pronto va a poder volver a sus actividades.'],
    trap:'Pronto lo vamos a tener de vuelta en sus pies.',
    careful:'It is about recovering, not walking. With a patient who can’t stand, the literal would be cruel.',
    group:'outlook', register:'neutral',
    heard:'The surgery went well. We’ll have you back on your feet in no time.',
    heardEs:'La cirugía salió bien. Pronto se va a recuperar.',
    esChecked:false
  },
  {
    id:'keep-an-eye', en:'Let’s keep an eye on it.',
    means:'We’ll watch it over time; no treatment for now.',
    say:'Vamos a vigilarlo.', alsoOk:['Vamos a estar pendientes de eso.'],
    trap:'Vamos a mantener un ojo en eso.',
    careful:'It means watching, not ignoring. Patients can hear “nothing will be done”: make sure the follow-up comes through.',
    group:'wait', register:'neutral',
    heard:'The spot on your lung is small. Let’s keep an eye on it.',
    heardEs:'La mancha en el pulmón es pequeña. Vamos a vigilarla.',
    esChecked:false
  },
  {
    id:'wait-and-see', en:'Let’s wait and see.',
    means:'We’ll wait for time or results before deciding.',
    say:'Vamos a esperar a ver cómo evoluciona.', alsoOk:['Vamos a esperar y ver.'],
    trap:'',
    careful:'This one carries over almost word for word. “A ver cómo sigue” sounds natural.',
    group:'wait', register:'neutral',
    heard:'The swelling may go down on its own. Let’s wait and see.',
    heardEs:'Puede que la hinchazón baje sola. Vamos a esperar a ver cómo evoluciona.',
    esChecked:false
  },
  {
    id:'play-it-by-ear', en:'We’ll play it by ear.',
    means:'We’ll decide as we go, depending on how things develop.',
    say:'Vamos a ir decidiendo según cómo vaya.',
    trap:'Lo vamos a tocar de oído.',
    careful:'“Tocar de oído” is real Spanish, but for playing music without sheet music. It won’t carry “decide as we go”.',
    group:'wait', register:'neutral',
    heard:'We’ll play it by ear with the pain medicine after surgery.',
    heardEs:'Con el medicamento para el dolor después de la cirugía, vamos a ir decidiendo según cómo vaya.',
    esChecked:false
  },
  {
    id:'jury-is-out', en:'The jury is still out.',
    means:'It isn’t known yet; the evidence is unclear.',
    say:'Todavía no se sabe con certeza.',
    trap:'El jurado todavía está afuera.',
    careful:'A patient can hear “jurado” as something legal. Nothing here is in court.',
    group:'wait', register:'neutral',
    heard:'The jury is still out on whether that diet helps.',
    heardEs:'Todavía no se sabe con certeza si esa dieta ayuda.',
    esChecked:false
  },
  {
    id:'cross-that-bridge', en:'We’ll cross that bridge when we come to it.',
    means:'We’ll deal with that if and when it happens.',
    say:'Si llega a pasar, lo vemos en ese momento.', alsoOk:['Si llega el momento, lo vemos.'],
    trap:'Cruzaremos ese puente cuando lleguemos a él.',
    group:'wait', register:'neutral',
    heard:'Dialysis? We’ll cross that bridge when we come to it.',
    heardEs:'¿Diálisis? Si llega a pasar, lo vemos en ese momento.',
    esChecked:false
  },
  {
    id:'rule-out', en:'We want to rule out a blood clot.',
    means:'We want to make sure it is NOT a blood clot.',
    say:'Queremos descartar un coágulo.',
    trap:'Queremos eliminar un coágulo.',
    careful:'“Eliminar” says there is a clot to remove. “Descartar” says they are checking there isn’t one. It changes what the patient thinks they have.',
    group:'wait', register:'neutral',
    heard:'Your leg is swollen, so we want to rule out a blood clot.',
    heardEs:'Tiene la pierna hinchada, así que queremos descartar un coágulo.',
    esChecked:false
  },
  {
    id:'sugarcoat', en:'I won’t sugarcoat it.',
    means:'I’ll say it directly, though it’s hard news.',
    say:'Le voy a hablar con franqueza.', alsoOk:['Se lo voy a decir sin rodeos.'],
    trap:'No se lo voy a cubrir de azúcar.',
    careful:'It warns that bad news is coming. Keep the warning: the patient needs that second to brace.',
    group:'plain', register:'neutral',
    heard:'I won’t sugarcoat it: the infection has spread.',
    heardEs:'Le voy a hablar con franqueza: la infección se ha extendido.',
    esChecked:false
  },
  {
    id:'bottom-line', en:'The bottom line is you need surgery.',
    means:'The most important point is that you need surgery.',
    say:'Lo más importante es que necesita cirugía.', alsoOk:['En resumen, necesita cirugía.'],
    trap:'La línea de fondo es que necesita cirugía.',
    group:'plain', register:'neutral',
    heard:'We tried the medicines. The bottom line is you need surgery.',
    heardEs:'Ya probamos los medicamentos. Lo más importante es que necesita cirugía.',
    esChecked:false
  },
  {
    id:'red-flag', en:'That’s a red flag.',
    mark:'a red flag',
    means:'That’s a warning sign of something serious.',
    say:'Esa es una señal de alarma.',
    trap:'Esa es una bandera roja.',
    careful:'“Bandera roja” is spreading in some Spanish, but not every patient will know it. “Señal de alarma” is clear to all.',
    group:'plain', register:'neutral',
    heard:'Blood in your stool is a red flag. Call us right away.',
    heardEs:'La sangre en las heces es una señal de alarma. Llámenos enseguida.',
    esChecked:false
  },
  {
    id:'ballpark', en:'Just give me a ballpark number.',
    means:'Give me a rough estimate.',
    say:'Dígame un número aproximado.', alsoOk:['Más o menos, ¿cuántos?'],
    trap:'Deme un número de estadio.',
    group:'plain', register:'neutral',
    heard:'How many cigarettes a day? Just give me a ballpark number.',
    heardEs:'¿Cuántos cigarrillos al día? Dígame un número aproximado.',
    esChecked:false
  },
  {
    id:'hang-in-there', en:'Hang in there.',
    means:'Keep going; don’t give up.',
    say:'Ánimo, no se rinda.', alsoOk:['Aguante, ánimo.'],
    trap:'Cuélguese ahí.',
    careful:'Word for word it reads as hanging yourself. Never render it literally.',
    group:'comfort', register:'neutral',
    heard:'I know the treatment is hard. Hang in there.',
    heardEs:'Sé que el tratamiento es difícil. Ánimo, no se rinda.',
    esChecked:false
  },
  {
    id:'under-the-weather', en:'Are you feeling under the weather?',
    mark:'under the weather',
    means:'Are you feeling a bit sick?',
    say:'¿Se siente un poco mal?',
    trap:'¿Se siente bajo el clima?',
    group:'comfort', register:'neutral',
    heard:'You seem a little under the weather today.',
    heardEs:'Parece que hoy se siente un poco mal.',
    esChecked:false
  },
  {
    id:'bite-the-bullet', en:'Sometimes you have to bite the bullet.',
    means:'Sometimes you have to accept something unpleasant because it’s needed.',
    say:'A veces hay que hacerlo aunque cueste.', alsoOk:['A veces hay que aguantarse.'],
    trap:'A veces hay que morder la bala.',
    group:'comfort', register:'neutral',
    heard:'I know the shots hurt, but sometimes you have to bite the bullet.',
    heardEs:'Sé que las inyecciones duelen, pero a veces hay que hacerlo aunque cueste.',
    esChecked:false
  },
  {
    id:'good-hands', en:'You’re in good hands.',
    means:'The people caring for you are skilled; you can trust them.',
    say:'Está en buenas manos.',
    trap:'',
    careful:'The same saying exists in Spanish. Use it.',
    group:'comfort', register:'neutral',
    heard:'Dr. Lee has done this hundreds of times. You’re in good hands.',
    heardEs:'Dr. Lee ha hecho esto cientos de veces. Está en buenas manos.',
    esChecked:false
  },
  {
    id:'piece-of-cake', en:'This procedure is a piece of cake.',
    means:'This procedure is very easy.',
    say:'Este procedimiento es muy sencillo.', alsoOk:['Este procedimiento es pan comido.'],
    trap:'Este procedimiento es un pedazo de pastel.',
    careful:'Promise no more than the clinician did: easy for them may not feel easy to the patient.',
    group:'comfort', register:'neutral',
    heard:'Don’t worry, this procedure is a piece of cake.',
    heardEs:'No se preocupe, este procedimiento es muy sencillo.',
    esChecked:false
  },
  {
    id:'sleep-on-it', en:'Why don’t you sleep on it?',
    means:'Take the night to think before you decide.',
    say:'¿Por qué no lo piensa con calma esta noche?', alsoOk:['Consúltelo con la almohada.'],
    trap:'¿Por qué no duerme sobre eso?',
    group:'comfort', register:'neutral',
    heard:'You don’t have to decide about the surgery today. Why don’t you sleep on it?',
    heardEs:'No tiene que decidir hoy lo de la cirugía. ¿Por qué no lo piensa con calma esta noche?',
    esChecked:false
  },
  {
    id:'take-it-easy', en:'Take it easy for a few days.',
    means:'Rest and avoid effort for a few days.',
    say:'Descanse y no haga esfuerzos por unos días.',
    trap:'Tómelo con calma por unos días.',
    careful:'“Tómelo con calma” can mean don’t worry or don’t rush. After a procedure the clinician means physical rest, so say that plainly.',
    group:'comfort', register:'neutral',
    heard:'After the biopsy, take it easy for a few days.',
    heardEs:'Después de la biopsia, descanse y no haga esfuerzos por unos días.',
    esChecked:false
  },
];
