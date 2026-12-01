import os, re, json
D = "/home/claude/deck/project/slides"
def hdr(eb, en, es): return f'<p class="eyebrow">{eb}</p>\n<h2 class="h2b">{en}</h2>\n<p class="h2es">{es}</p>\n'
def bi(en, es): return f'<div class="bi">\n<div><p class="lang">EN</p><p class="body">{en}</p></div>\n<div><p class="lang">ES</p><p class="body es-b">{es}</p></div>\n</div>\n'
def vocab(pairs): return '<div class="vocab">' + ''.join(f'<p class="v">{a} · <i>{b}</i></p>' for a,b in pairs) + '</div>\n'
def sec(id, inner, cls="", style=""):
    c = f' class="{cls}"' if cls else ''; s = f' style="{style}"' if style else ''
    return f'<section id="{id}"{c}{s}>\n{inner}</section>\n'
S = {}

S["cover"] = sec("cover", '''<svg aria-label="" style="position:absolute;left:1072px;top:180px;width:720px;height:720px" width="720" height="720" viewBox="0 0 720 720" xmlns="http://www.w3.org/2000/svg">
<circle cx="360" cy="360" r="300" fill="none" stroke="#F2A3B0" stroke-opacity="0.18" stroke-width="2"/>
<circle cx="360" cy="360" r="230" fill="none" stroke="#F2A3B0" stroke-opacity="0.35" stroke-width="3"/>
<g><circle cx="360" cy="360" r="160" fill="none" stroke="#F2A3B0" stroke-width="10" stroke-dasharray="40 26" stroke-linecap="round"/><animateTransform attributeName="transform" type="rotate" from="0 360 360" to="360 360 360" dur="14s" repeatCount="indefinite"/></g>
<circle cx="360" cy="360" r="96" fill="#1E2E52"/>
<circle cx="360" cy="360" r="40" fill="#B23A4F"/>
<path d="M0 360 L200 360 C230 360 240 340 260 340 C280 340 290 380 310 380 C330 380 340 360 360 360 L720 360" fill="none" stroke="#F6F5F1" stroke-opacity="0.5" stroke-width="4"/>
</svg>
<div class="cover-rule"></div>
<p class="eyebrow">Interpreter study deck · Bilingual</p>
<h1>LVAD teaching</h1>
<p class="cover-lead" style="width:860px">The device, the care, and the Spanish to say it.</p>
<p class="statement-es" style="margin-top:20px;width:860px;font-size:32px">El dispositivo, los cuidados y cómo decirlo en español.</p>
''', "dark", "justify-content:center")

S["hf"] = sec("hf", hdr("The condition", "Why the heart needs help", "Por qué el corazón necesita ayuda") + bi(
"In advanced heart failure the left ventricle can’t pump enough blood to the body. Ejection fraction, the share of blood pushed out with each beat, falls far below normal. Patients are short of breath at rest, tire easily and retain fluid, despite full medical treatment.",
"En la insuficiencia cardíaca avanzada, el ventrículo izquierdo no logra bombear suficiente sangre al cuerpo. La fracción de eyección, el porcentaje de sangre que expulsa en cada latido, cae muy por debajo de lo normal. El paciente tiene falta de aire en reposo, se cansa con facilidad y retiene líquido, pese a un tratamiento médico completo.") + '''<div style="margin-top:44px">
<div class="efrow"><p class="ef-l">Normal EF · <i>FE normal</i></p><div class="track"><div class="fill" style="width:62%;background:#14213D"></div></div><p class="ef-v">55 to 70%</p></div>
<div class="efrow" style="margin:0"><p class="ef-l">Advanced HF · <i>IC avanzada</i></p><div class="track"><div class="fill" style="width:22%;background:#B23A4F"></div></div><p class="ef-v">often ≤25%</p></div>
</div>
''')

S["what"] = sec("what", '''<div style="position:absolute;left:992px;top:150px;width:800px;height:780px">
<svg aria-label="Diagram of the heart with an LVAD pump at the left ventricular apex and an outflow graft to the aorta" width="800" height="780" viewBox="0 0 800 780" xmlns="http://www.w3.org/2000/svg">
<path d="M400 730 C170 600 70 420 110 280 C150 150 320 120 400 230 C480 120 650 150 690 280 C730 420 630 600 400 730 Z" fill="#F0D9DE"/>
<path d="M400 245 C470 150 640 165 680 290 C715 420 620 590 400 722 C395 560 390 420 400 245 Z" fill="#DDA9B4"/>
<path d="M400 250 C390 420 395 560 400 715" fill="none" stroke="#B23A4F" stroke-opacity="0.35" stroke-width="3" stroke-dasharray="10 10"/>
<path d="M440 250 C440 160 450 92 530 82 C600 74 640 112 640 172" fill="none" stroke="#14213D" stroke-width="34" stroke-linecap="round"/>
<path d="M490 660 C760 640 790 330 700 230 C640 165 560 150 470 178" fill="none" stroke="#B23A4F" stroke-width="22" stroke-linecap="round"/>
<circle cx="490" cy="660" r="8" fill="#FBFBF8"><animateMotion dur="3s" repeatCount="indefinite" path="M0 0 C270 -20 300 -330 210 -430 C150 -495 70 -510 -20 -482"/></circle>
<circle cx="490" cy="660" r="8" fill="#FBFBF8"><animateMotion dur="3s" begin="1s" repeatCount="indefinite" path="M0 0 C270 -20 300 -330 210 -430 C150 -495 70 -510 -20 -482"/></circle>
<circle cx="490" cy="660" r="8" fill="#FBFBF8"><animateMotion dur="3s" begin="2s" repeatCount="indefinite" path="M0 0 C270 -20 300 -330 210 -430 C150 -495 70 -510 -20 -482"/></circle>
<path d="M410 740 C350 772 250 776 120 762" fill="none" stroke="#4A5568" stroke-width="9" stroke-linecap="round"/>
<circle cx="440" cy="690" r="62" fill="#14213D"/>
<g><circle cx="440" cy="690" r="36" fill="none" stroke="#F2A3B0" stroke-width="7" stroke-dasharray="16 10"/><animateTransform attributeName="transform" type="rotate" from="0 440 690" to="360 440 690" dur="2.5s" repeatCount="indefinite"/></g>
</svg>
<p style="position:absolute;left:500px;top:420px;width:180px;font-size:26px;font-weight:600;color:#14213D;margin:0">LV · <i>VI</i></p>
<p style="position:absolute;left:600px;top:14px;width:180px;font-size:24px;color:#14213D;margin:0">Aorta</p>
</div>
<div style="width:800px">
''' + hdr("The device", "Apex in, aorta out", "Entra por el ápice, sale a la aorta") + '''<p class="body">The pump sits at the apex of the left ventricle. It pulls blood in and sends it through an outflow graft to the ascending aorta. A driveline runs out through the skin of the abdomen.</p>
<p class="body es-b" style="margin-top:16px">La bomba se coloca en la punta (ápice) del ventrículo izquierdo. Toma la sangre y la envía por un injerto de salida a la aorta ascendente. Un cable sale a través de la piel del abdomen.</p>
<div class="legend" style="margin-top:32px">
<div class="lg"><div class="sw" style="background:#14213D"></div><p class="lg-t">Pump · <i>bomba</i></p></div>
<div class="lg"><div class="sw" style="background:#B23A4F"></div><p class="lg-t">Outflow graft · <i>injerto de salida</i></p></div>
<div class="lg"><div class="sw" style="background:#4A5568"></div><p class="lg-t">Driveline · <i>cable de transmisión</i></p></div>
</div>
</div>
''')

S["how"] = sec("how", '''<svg aria-label="A rotor spinning inside the pump housing, suspended by magnets" style="position:absolute;left:1232px;top:300px;width:560px;height:560px" width="560" height="560" viewBox="0 0 560 560" xmlns="http://www.w3.org/2000/svg">
<circle cx="280" cy="280" r="250" fill="#E8EDF4"/>
<circle cx="280" cy="280" r="210" fill="none" stroke="#14213D" stroke-width="14"/>
<circle cx="280" cy="280" r="182" fill="none" stroke="#F2A3B0" stroke-width="3" stroke-dasharray="6 12"/>
<g>
<circle cx="280" cy="280" r="150" fill="#14213D"/>
<path d="M280 280 C300 220 330 170 390 150" fill="none" stroke="#F2A3B0" stroke-width="16" stroke-linecap="round"/>
<path d="M280 280 C340 300 390 330 410 390" fill="none" stroke="#F2A3B0" stroke-width="16" stroke-linecap="round"/>
<path d="M280 280 C260 340 230 390 170 410" fill="none" stroke="#F2A3B0" stroke-width="16" stroke-linecap="round"/>
<path d="M280 280 C220 260 170 230 150 170" fill="none" stroke="#F2A3B0" stroke-width="16" stroke-linecap="round"/>
<circle cx="280" cy="280" r="34" fill="#B23A4F"/>
<animateTransform attributeName="transform" type="rotate" from="0 280 280" to="360 280 280" dur="3s" repeatCount="indefinite"/>
</g>
</svg>
<div style="width:1040px">
''' + hdr("How it works", "A rotor floating on magnets", "Un rotor suspendido por imanes") + '''<p class="body">Inside, a rotor spins while held in place by magnets, so it never touches the housing. That means less wear and less damage to blood cells. It spins thousands of times a minute and pushes blood forward without stopping: continuous flow. That’s why the pulse can be faint or absent.</p>
<p class="body es-b" style="margin-top:16px">Adentro, un rotor gira suspendido por imanes, sin tocar la carcasa. Eso significa menos desgaste y menos daño a los glóbulos rojos. Gira miles de veces por minuto y empuja la sangre sin parar: flujo continuo. Por eso el pulso puede ser débil o no sentirse.</p>
''' + vocab([("rotor","rotor"),("magnetically levitated","levitado magnéticamente"),("housing","carcasa"),("continuous flow","flujo continuo")]) + '</div>\n')

def card3(en, es, ten, tes): return f'<div class="card"><h3>{en}</h3><p class="es">{es}</p><p class="txt-s">{ten}</p><p class="txt-s es-t">{tes}</p></div>'
S["who"] = sec("who", hdr("Indications", "Who gets one, and why", "Quién lo recibe y por qué") + '<div class="grid3">' +
 card3("Bridge to transplant","Puente al trasplante","Keeps the patient alive, and stronger, until a donor heart is available.","Mantiene al paciente con vida, y más fuerte, hasta que haya un corazón donado.") +
 card3("Destination therapy","Terapia de destino","Permanent, for patients who can’t receive a transplant.","Permanente, para pacientes que no pueden recibir un trasplante.") +
 card3("Bridge to candidacy","Puente a la candidatura","Buys time to see if the patient can become a transplant candidate.","Da tiempo para ver si el paciente puede llegar a ser candidato a trasplante.") +
 '</div>\n', "alt")

def tlnode(n, en, es, txt): return f'<div><div class="dot"><p>{n}</p></div><h3>{en}</h3><p class="es">{es}</p><p class="txt-s">{txt}</p></div>'
S["surgery"] = sec("surgery", '<div style="position:absolute;left:172px;top:418px;width:1272px;height:4px;background:#D3DAE5"></div>\n' + hdr("Surgery and recovery","From the OR to the step-down unit","Del quirófano a cuidados intermedios") + '<div class="tl4">' +
 tlnode(1,"Surgery","Cirugía","Open-heart, usually through the breastbone, on the heart-lung machine") +
 tlnode(2,"ICU","Cuidados intensivos","Ventilator, drains and lines at first") +
 tlnode(3,"Step-down","Cuidados intermedios","Walking, weaning lines, teaching starts") +
 tlnode(4,"Discharge","Alta","Only after patient and caregiver pass teach-back") + '</div>\n' +
 vocab([("breastbone / sternotomy","esternón / esternotomía"),("heart-lung machine","circulación extracorpórea"),("drains","drenajes"),("ventilator","respirador")]))

def tln6(n, en, es): return f'<div><div class="dot"><p>{n}</p></div><h3>{en}</h3><p class="es">{es}</p></div>'
S["session"] = sec("session", '<div style="position:absolute;left:172px;top:418px;width:1406px;height:4px;background:#C5CEDC"></div>\n' + hdr("The teaching session","The usual running order","El orden habitual") + '<div class="tl">' +
 tln6(1,"Equipment","El equipo") + tln6(2,"Power","La energía") + tln6(3,"Alarms","Las alarmas") + tln6(4,"Dressing","El vendaje") + tln6(5,"Meds","Los medicamentos") + tln6(6,"Teach-back","La demostración") + '</div>\n' +
 bi("Expect hours, often split across visits. The caregiver learns everything and is tested too.","Puede durar horas, a menudo en varias visitas. El cuidador aprende todo y también lo evalúan."), "alt")

S["hardware"] = sec("hardware", hdr("The system","What’s connected to what","Qué se conecta con qué") + '''<div style="position:relative;width:1664px;height:560px">
<x-connector class="wire" x1="380" y1="270" x2="640" y2="270" head="none"></x-connector>
<x-connector class="wire-day" x1="1040" y1="230" x2="1300" y2="110" route="elbow" head="end"></x-connector>
<x-connector class="wire-night" x1="1040" y1="310" x2="1300" y2="440" route="elbow" head="end"></x-connector>
<div class="node" style="left:0;top:160px;width:380px;height:220px"><x-icon name="Activity"></x-icon><h3>Pump</h3><p class="es">Bomba</p><p class="txt">Inside the chest · <i>en el pecho</i></p></div>
<p class="wire-label" style="left:390px;top:196px;width:240px">driveline<br>cable de transmisión</p>
<div class="node" style="left:640px;top:160px;width:400px;height:220px"><x-icon name="Settings"></x-icon><h3>System controller</h3><p class="es">Controlador</p><p class="txt">On the belt · <i>en el cinturón</i></p></div>
<div class="node" style="left:1300px;top:0;width:364px;height:220px"><x-icon name="Lightning"></x-icon><h3>Two batteries</h3><p class="es">Dos baterías</p><p class="txt">Day · <i>de día</i></p></div>
<div class="node" style="left:1300px;top:330px;width:364px;height:220px"><x-icon name="Home"></x-icon><h3>Mobile power unit</h3><p class="es">Unidad de alimentación</p><p class="txt">Night · <i>de noche</i></p></div>
<div class="node backup" style="left:640px;top:430px;width:400px;height:120px"><h3>Backup controller</h3><p class="es">Controlador de respaldo</p></div>
</div>
''')

S["power"] = sec("power", '''<p class="eyebrow">The rule they’ll drill most</p>
<p class="big-statement">Never both power sources at once.</p>
<p class="statement-es">“Nunca desconecte las dos fuentes de energía a la vez.”</p>
<p class="statement-sub">With both off, the pump stops. · <i>Si las dos se desconectan, la bomba se detiene.</i></p>
''', "dark", "justify-content:center")

S["energy"] = sec("energy", hdr("Power, day and night","Batteries, wall power, outages","Baterías, corriente y apagones") + bi(
"By day, two batteries clip onto the controller. They swap one at a time for a charged battery. At night, the system plugs into the mobile power unit at the wall. Patients are often told to register with their electric company in case of an outage, and to carry charged spares everywhere.",
"De día, dos baterías se conectan al controlador. Se cambian una a la vez por una batería cargada. De noche, el sistema se conecta a la unidad de alimentación en la pared. Muchas veces se le indica al paciente que se registre con la compañía de electricidad por si hay un apagón, y que lleve baterías cargadas de repuesto a todas partes.") +
 vocab([("battery charger","cargador de baterías"),("wall outlet","tomacorriente"),("power outage","apagón"),("spare batteries","baterías de repuesto"),("charged","cargada")]), "alt")

S["alarms"] = sec("alarms", hdr("Alarms","The controller only speaks English","El controlador solo habla inglés") + '''<div style="display:grid;grid-template-columns:520px 1fr;gap:72px;align-items:start">
<div class="device" style="width:520px"><div class="screen">
<div class="banner"><x-icon name="Warning"></x-icon><p>LOW FLOW</p></div>
<p class="ro">Flow <b>3.1</b> L/min</p>
<p class="ro">Speed <b>5,400</b> rpm</p>
</div><div class="knobs"><div class="knob"></div><div class="knob"></div></div></div>
<div style="display:flex;flex-direction:column;gap:20px">
<div class="lvl adv"><p class="lvl-k">Yellow: advisory</p><p class="lvl-es">Amarilla: alarma de advertencia</p><p class="lvl-t">Low battery, low flow · <i>batería baja, flujo bajo</i></p></div>
<div class="lvl haz"><p class="lvl-k">Red: hazard</p><p class="lvl-es">Roja: alarma de peligro</p><p class="lvl-t">Pump off, driveline disconnected · <i>bomba detenida, cable desconectado</i></p></div>
<p class="note" style="margin:4px 0 0">Keep the prompt in English: <b>“la alarma que dice ‘Low Flow’.”</b></p>
</div>
</div>
''')

def tile(k, kes, v, u, en, es): return f'<div class="tile"><p class="tile-k">{k} · {kes}</p><p class="tile-v">{v}</p><p class="tile-u">{u}</p><p class="txt-s" style="color:#C9D3E3;margin-top:16px">{en}</p><p class="txt-s" style="color:#F2A3B0;font-style:italic;margin-top:8px">{es}</p></div>'
S["readings"] = sec("readings", hdr("The readout","What the numbers mean","Qué significan los números") + '<div class="grid4">' +
 tile("Speed","Velocidad","5,400","rpm · revoluciones por minuto","Set by the team. It doesn’t change on its own.","La fija el equipo. No cambia sola.") +
 tile("Flow","Flujo","4.8","L/min · litros por minuto","Calculated from power and speed, not measured.","Se calcula con la potencia y la velocidad; no se mide.") +
 tile("Power","Potencia","4.2","watts · vatios","A steady rise can mean a clot in the pump.","Si sube y se mantiene, puede indicar un coágulo.") +
 tile("PI","IP","3.5","pulsatility index · índice de pulsatilidad","Reflects the heart’s own beats. A drop can mean low fluid.","Refleja los latidos propios. Si baja, puede faltar volumen.") +
 '</div>\n<p class="footnote">Example values. The team sets each patient’s targets. · <i>Valores de ejemplo.</i></p>\n', "alt")

S["map"] = sec("map", hdr("Blood pressure","No pulse? Measure by Doppler","¿Sin pulso? Se mide con Doppler") + bi(
"With continuous flow the pulse is often too weak to feel, and automatic cuffs may fail. The nurse inflates a manual cuff and listens with a Doppler probe. The pressure where the first sound returns is recorded as the MAP. The team sets the target range.",
"Con flujo continuo, el pulso suele ser demasiado débil para sentirlo, y los tensiómetros automáticos pueden fallar. La enfermera infla un manguito manual y escucha con una sonda Doppler. La presión en la que vuelve el primer sonido se anota como la presión arterial media. El equipo fija el rango deseado.") +
 vocab([("cuff","manguito"),("Doppler probe","sonda Doppler"),("blood pressure monitor","tensiómetro"),("mean arterial pressure","presión arterial media"),("pulse you can feel","pulso palpable")]))

S["meds"] = sec("meds", hdr("Medications","Blood thinners, for life","Anticoagulantes, de por vida") + bi(
"Blood can clot on the pump, so patients take warfarin, adjusted with INR blood tests to stay in the team’s range. Many programs add aspirin. Vitamin K, found in leafy greens, changes how warfarin works, so the diet should stay consistent. Ibuprofen and similar painkillers are avoided unless the team approves.",
"La sangre puede coagularse en la bomba, así que el paciente toma warfarina, que se ajusta con análisis de INR para mantenerse en el rango del equipo. Muchos programas agregan aspirina. La vitamina K, que está en las verduras de hoja verde, cambia el efecto de la warfarina, así que la dieta debe ser constante. Se evitan el ibuprofeno y analgésicos parecidos, salvo que el equipo lo autorice.") +
 vocab([("blood thinner","anticoagulante"),("warfarin","warfarina"),("leafy greens","verduras de hoja verde"),("painkiller","analgésico"),("blood test","análisis de sangre")]), "alt")

S["driveline"] = sec("driveline", hdr("Driveline care","Keeping the exit site clean","Cómo mantener limpio el sitio de salida") + bi(
"The exit site is an open path for bacteria. Dressing changes use sterile technique: mask, sterile gloves and an antiseptic such as chlorhexidine, on the program’s schedule. An anchor keeps the cable still, because tugging damages the site. Redness, drainage, odor or fever get reported right away.",
"El sitio de salida es una entrada para las bacterias. El cambio de vendaje se hace con técnica estéril: mascarilla, guantes estériles y un antiséptico como la clorhexidina, con la frecuencia que indique el programa. Un fijador mantiene quieto el cable, porque los tirones dañan el sitio. El enrojecimiento, la secreción, el mal olor o la fiebre se reportan de inmediato.") +
 vocab([("exit site","sitio de salida"),("sterile gloves","guantes estériles"),("anchor","fijador"),("drainage","secreción"),("tugging","tirones"),("redness","enrojecimiento")]))

S["risks"] = sec("risks", hdr("Warning signs","What they’ll be told to watch","Señales de alarma") + '''<div style="display:grid;grid-template-columns:1fr 1fr;gap:80px">
<div>
<div class="sig"><p class="sig-en">Exit-site infection</p><p class="sig-es">infección en el sitio de salida</p></div>
<div class="sig"><p class="sig-en">Bleeding: nose, black stools</p><p class="sig-es">sangrado: nariz, heces negras</p></div>
<div class="sig"><p class="sig-en">Stroke</p><p class="sig-es">derrame cerebral, ACV</p></div>
<div class="sig"><p class="sig-en">Low flow, often dehydration</p><p class="sig-es">flujo bajo, a menudo deshidratación</p></div>
<div class="sig" style="border-bottom:none"><p class="sig-en">Right heart failure</p><p class="sig-es">insuficiencia cardíaca derecha</p></div>
</div>
<div class="card" style="padding:40px">
<h3 style="font-size:38px">Pump thrombosis</h3>
<p class="es">trombosis de la bomba</p>
<p class="txt-s">Destroyed red cells (hemolysis) darken the urine.</p>
<p class="txt-s es-t">Los glóbulos rojos destruidos (hemólisis) oscurecen la orina.</p>
<div class="swatches" style="margin-top:20px">
<div><div class="swatch" style="background:#EBC85A;width:130px;height:130px"></div><p class="sw-l">usual</p></div>
<div><div class="swatch" style="background:#8A5426;width:130px;height:130px"></div><p class="sw-l">“color té”</p></div>
<div><div class="swatch" style="background:#3A2115;width:130px;height:130px"></div><p class="sw-l">“Coca-Cola”</p></div>
</div>
</div>
</div>
''')

S["complications"] = sec("complications", hdr("Complications","Why they happen","Por qué ocurren") + '<div class="grid2 tight">' +
 card3("GI bleeding","Sangrado gastrointestinal","Continuous flow helps fragile vessels form in the gut; blood thinners make them bleed.","El flujo continuo favorece vasos frágiles en el intestino; los anticoagulantes los hacen sangrar.") +
 card3("Stroke","Derrame cerebral (ACV)","From a clot or a bleed in the brain.","Por un coágulo o un sangrado en el cerebro.") +
 card3("Right heart failure","Insuficiencia cardíaca derecha","The right side may not keep up with what the pump moves.","El lado derecho puede no dar abasto con lo que mueve la bomba.") +
 card3("Arrhythmias","Arritmias","Many patients also have an ICD, an implanted defibrillator.","Muchos también tienen un DAI, un desfibrilador implantable.") +
 '</div>\n', "alt")

def rule(en, es, ten, tes): return f'<div class="card"><h3>{en}</h3><p class="es">{es}</p><p class="txt-s">{ten}</p><p class="txt-s es-t">{tes}</p></div>'
S["home"] = sec("home", hdr("Life at home","The rules that surprise patients","Las reglas que sorprenden") + '<div class="grid3 tight">' +
 rule("Never submerge","Nunca sumergir","No baths, pools or swimming.","Nada de bañeras, piscinas ni natación.") +
 rule("Keep it dry","Mantenerlo seco","Controller and connections never get wet.","El controlador y las conexiones nunca se mojan.") +
 rule("Shower kit only","Solo con bolsa para la ducha","Once the team clears it.","Cuando el equipo lo autorice.") +
 rule("No MRI","Nada de resonancia magnética","The magnet and the pump don’t mix.","El imán y la bomba no son compatibles.") +
 rule("No contact sports","Nada de deportes de contacto","A hit can pull the driveline.","Un golpe puede jalar el cable.") +
 rule("Travel with everything","Viajar con todo el equipo","Spares, backup controller, charger.","Repuestos, controlador de respaldo, cargador.") +
 '</div>\n')

S["emergency"] = sec("emergency", hdr("Emergencies","When something goes wrong","Cuando algo sale mal") + bi(
"In a true emergency, call 911, then the VAD team. Show responders the emergency card: it explains the device and that a pulse may not be felt. Bring the backup controller and spare batteries to the hospital. The card and the team guide decisions such as chest compressions.",
"En una emergencia real, llame al 911 y después al equipo de VAD. Muestre la tarjeta de emergencia a los paramédicos: explica el dispositivo y que quizá no se sienta el pulso. Lleve al hospital el controlador de respaldo y baterías de repuesto. La tarjeta y el equipo orientan decisiones como las compresiones torácicas.") +
 vocab([("emergency card","tarjeta de emergencia"),("paramedics","paramédicos"),("chest compressions","compresiones torácicas"),("unresponsive","que no responde")]), "dark")

def gtable(rows): return '<table class="tbl"><tr><th style="width:52%">English</th><th>Español</th></tr>' + ''.join(f'<tr><td class="k">{a}</td><td class="s">{b}</td></tr>' for a,b in rows) + '</table>'
S["glossary1"] = sec("glossary1", hdr("Glossary 1","The device","El dispositivo") + '<div class="grid2" style="gap:72px">' +
 gtable([("Apex","ápice, punta"),("Outflow graft","injerto de salida"),("Ascending aorta","aorta ascendente"),("Rotor","rotor"),("Magnetically levitated","levitado magnéticamente"),("Continuous flow","flujo continuo")]) +
 gtable([("Driveline","cable de transmisión"),("Controller","controlador"),("Mobile power unit","unidad de alimentación"),("Battery charger","cargador de baterías"),("Watts","vatios"),("Revolutions per minute","revoluciones por minuto")]) + '</div>\n', "alt")
S["glossary2"] = sec("glossary2", hdr("Glossary 2","Care and complications","Cuidados y complicaciones") + '<div class="grid2" style="gap:72px">' +
 gtable([("Submerge, submerged","sumergir, sumergido"),("Shower kit","bolsa para la ducha"),("Sterile dressing change","cambio de vendaje estéril"),("Anchor","fijador"),("Cuff","manguito"),("Pulsatility index","índice de pulsatilidad")]) +
 gtable([("Hemolysis","hemólisis"),("Pump thrombosis","trombosis de la bomba"),("GI bleed","sangrado gastrointestinal"),("Ejection fraction","fracción de eyección"),("Power outage","apagón"),("Chest compressions","compresiones torácicas")]) + '</div>\n')

def bub(a, b): return f'<div class="bub l"><p>{a}</p></div><div class="bub r"><p>{b}</p></div>'
S["lines-en"] = sec("lines-en", hdr("From the team","Lines you’ll hear, rendered","Frases del equipo, interpretadas") + '<div class="bubbles"><p class="who">Coordinator</p><p class="who">You</p>' +
 bub("“Keep the driveline secured to your body.”","“Mantenga el cable fijo al cuerpo.”") +
 bub("“Never submerge the controller.”","“Nunca sumerja el controlador.”") +
 bub("“A continuous alarm means call us right away.”","“Si la alarma es continua, llámenos de inmediato.”") +
 bub("“Your INR goal is between two and three.”","“Su meta de INR es entre dos y tres.”") + '</div>\n')
S["lines-es"] = sec("lines-es", hdr("From the patient","Questions that come up","Preguntas que surgen") + '<div class="bubbles"><p class="who">Patient</p><p class="who">You</p>' +
 bub("“¿Y si se va la luz?”","“What if the power goes out?”") +
 bub("“¿Puedo dormir de lado?”","“Can I sleep on my side?”") +
 bub("“¿Esto va a sonar toda la vida?”","“Is this going to hum for the rest of my life?”") +
 bub("“¿Y si me lo quiero quitar?”","“What if I want it taken out?”") + '</div>\n', "alt")

def trap(w, use, avoid): return f'<div class="card trap"><h3>{w}</h3><p class="use">{use}</p><p class="avoid">{avoid}</p></div>'
S["traps"] = sec("traps", hdr("Traps","Four that bite in this setting","Cuatro trampas en este contexto") + '<div class="grid2">' +
 trap("Discharge","at the exit site → <i>secreción, supuración</i>","not “alta”") +
 trap("Blood thinner","→ <i>anticoagulante</i>","“adelgazar” can sound like weight loss") +
 trap("Stroke","→ <i>derrame cerebral, ACV</i>","“ataque” alone is ambiguous") +
 trap("Low flow","→ <i>flujo bajo</i>","not “fluido”") + '</div>\n')

S["hard"] = sec("hard", hdr("Where it gets tricky","Specific to LVAD teaching","Lo difícil de esta enseñanza") + '<div class="grid2">' +
 '<div class="card"><h3>No standard term for driveline</h3><p class="txt">Set one with the coordinator up front, then hold it.</p></div>' +
 '<div class="card"><h3>Silent demos</h3><p class="txt">Hands-on steps go quiet. Ask for narration; confirm what “this one” is.</p></div>' +
 '<div class="card"><h3>Two learners tested</h3><p class="txt">Caregiver gets a teach-back too. Errors stay errors in your rendition.</p></div>' +
 '<div class="card"><h3>Deactivation questions</h3><p class="txt">With destination therapy, they can surface mid-teaching.</p></div></div>\n', "dark")

def qa(n, q, a): return f'<div><p class="q">{n}. {q}</p><p class="a fragment">{a}</p></div>'
S["quiz"] = sec("quiz", hdr("Check yourself","Six quick ones","Seis preguntas rápidas") + '<div class="qa" style="gap:22px">' +
 qa(1,"What does the PI reflect?","The heart’s own beats · los latidos propios del corazón") +
 qa(2,"Why is blood pressure taken by Doppler?","Continuous flow: the pulse is weak or absent · flujo continuo") +
 qa(3,"Cola-colored urine suggests…","Hemolysis, possible pump thrombosis · hemólisis") +
 qa(4,"“Watts” in Spanish?","Vatios") +
 qa(5,"“Never submerge the controller.”","“Nunca sumerja el controlador.”") +
 qa(6,"“Discharge” at the exit site?","Secreción o supuración, no “alta”") +
 '</div>\n<aside>Each answer appears on a click.</aside>\n', "alt")

ORDER = ["cover","hf","what","how","who","surgery","session","hardware","power","energy","alarms","readings","map","meds","driveline","risks","complications","home","emergency","glossary1","glossary2","lines-en","lines-es","traps","hard","quiz"]
assert set(ORDER) == set(S), set(ORDER) ^ set(S)
for f in os.listdir(D): os.remove(os.path.join(D, f))
for k in ORDER: open(os.path.join(D, k + ".html"), "w").write(S[k])
d = json.load(open("/home/claude/deck/project/deck.json"))
d["order"] = ORDER
d["title"] = "LVAD Teaching: Bilingual Study Deck for Interpreters"
d["sections"] = {
 "s1": {"description": "The condition and the device: what an LVAD is and how it works.", "start": "cover"},
 "s2": {"description": "Who gets one, the surgery and the teaching session.", "start": "who"},
 "s3": {"description": "Equipment, power and alarms.", "start": "hardware"},
 "s4": {"description": "Numbers, blood pressure, medications and driveline care.", "start": "readings"},
 "s5": {"description": "Warning signs, complications, home rules and emergencies.", "start": "risks"},
 "s6": {"description": "Glossary, interpreting lines, traps and a self-check.", "start": "glossary1"}}
json.dump(d, open("/home/claude/deck/project/deck.json", "w"), ensure_ascii=False)
txt = "".join(S.values())
print(len(ORDER), "slides; dashes:", txt.count("—") + txt.count("–"), "; ampersands in text:", len(re.findall(r"&(?!amp;)", re.sub(r"<[^>]+>", "", txt))))
