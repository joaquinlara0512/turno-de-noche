// Áreas con su peso en el EUNACOM. Dentro de cada una, los temas van del más preguntable al menos.
// [clave, tema, qué ejercitar]
export const TEMAS = {
  Cardiología: { peso: 10, temas: [
    ['ic-descompensada', 'Insuficiencia cardíaca descompensada', 'perfil hemodinámico, diurético EV, gatillante, fármacos al alta'],
    ['scasest', 'Síndrome coronario agudo sin supradesnivel de ST', 'troponinas seriadas, riesgo, antiagregación y anticoagulación, momento de la coronariografía'],
    ['fa-rapida', 'Fibrilación auricular con respuesta rápida', 'estabilidad, control de frecuencia, anticoagulación y causa de base'],
    ['iamcest', 'Infarto con supradesnivel de ST', 'reperfusión en red chilena, contraindicaciones de trombolisis, complicaciones'],
    ['endocarditis', 'Endocarditis infecciosa', 'hemocultivos antes del antibiótico, criterios de Duke, indicación de cirugía'],
    ['bav', 'Bloqueo auriculoventricular completo', 'atropina, marcapasos transitorio, fármacos que lo causan'],
    ['pericarditis-tapon', 'Pericarditis con taponamiento cardíaco', 'ECG, signos clínicos, drenaje urgente'],
    ['diseccion', 'Disección aórtica aguda', 'sospecha, control de frecuencia y presión, cirugía según tipo'],
    ['tv', 'Taquicardia ventricular', 'estabilidad, cardioversión, amiodarona, potasio y magnesio'],
    ['crisis-hta', 'Emergencia hipertensiva', 'daño de órgano, meta de descenso y fármaco según el órgano'] ] },
  Respiratorio: { peso: 10, temas: [
    ['nac', 'Neumonía adquirida en la comunidad grave', 'CURB-65 o PSI, criterios de UCI, antibiótico empírico, falla de tratamiento'],
    ['asma', 'Crisis asmática grave', 'gravedad, pCO₂ normal como alarma, magnesio, criterios de intubación'],
    ['derrame', 'Derrame pleural paraneumónico o empiema', 'criterios de Light, pH y glucosa, drenaje'],
    ['tep', 'Tromboembolismo pulmonar', 'probabilidad, riesgo, anticoagulación, reperfusión'],
    ['epoc', 'EPOC exacerbado', 'oxígeno con meta, ventilación no invasiva, antibiótico'],
    ['neumotorax', 'Neumotórax espontáneo y a tensión', 'descompresión sin esperar imagen, tubo pleural'],
    ['tuberculosis', 'Tuberculosis pulmonar', 'aislamiento, baciloscopía y prueba molecular, esquema y notificación en Chile'],
    ['hemoptisis', 'Hemoptisis masiva', 'vía aérea, lado que sangra, embolización'],
    ['sdra', 'Síndrome de distrés respiratorio agudo', 'criterios, ventilación protectora, prono'],
    ['epid', 'Enfermedad pulmonar difusa con exacerbación', 'imagen, diagnóstico diferencial, cuándo dar corticoides'] ] },
  Gastroenterología: { peso: 10, temas: [
    ['hda-variceal', 'Hemorragia digestiva variceal', 'octreotide o terlipresina, ceftriaxona, endoscopía en 12 horas, transfusión restrictiva'],
    ['pancreatitis', 'Pancreatitis aguda', 'criterios, volumen, nutrición precoz, causa biliar y complicaciones'],
    ['encefalopatia', 'Cirrosis con encefalopatía hepática', 'gatillantes, lactulosa, rifaximina, proteger la vía aérea'],
    ['colangitis', 'Colangitis aguda', 'criterios de Tokio, antibiótico, drenaje endoscópico'],
    ['pbe', 'Cirrosis con peritonitis bacteriana espontánea', 'punción de ascitis, cefotaxima o ceftriaxona, albúmina'],
    ['hda-ulcera', 'Hemorragia digestiva por úlcera péptica', 'reanimación, Blatchford, endoscopía, Helicobacter pylori'],
    ['shr', 'Síndrome hepatorrenal', 'descartar otras causas, albúmina, terlipresina, trasplante'],
    ['hepatitis-aguda', 'Hepatitis aguda grave o falla hepática', 'paracetamol y N-acetilcisteína, INR, derivación a trasplante'],
    ['hdb', 'Hemorragia digestiva baja', 'diferenciar de alta, colonoscopía, anticoagulantes'],
    ['clostridioides', 'Diarrea por Clostridioides difficile', 'gravedad, vancomicina oral o fidaxomicina, aislamiento'],
    ['eii', 'Colitis ulcerosa grave', 'criterios de Truelove y Witts, corticoide EV, tromboprofilaxis, rescate'] ] },
  Endocrinología: { peso: 5, temas: [
    ['insuf-suprarrenal', 'Crisis suprarrenal', 'hidrocortisona 100 mg sin esperar cortisol, sodio y potasio, volumen'],
    ['tirotoxica', 'Crisis tirotóxica', 'secuencia de propranolol, antitiroideo, yodo y corticoide'],
    ['hipercalcemia', 'Hipercalcemia grave', 'volumen, calcitonina, ácido zoledrónico, PTH'],
    ['mixedema', 'Coma mixedematoso', 'hidrocortisona antes de levotiroxina, hipotermia, sodio'],
    ['feocromocitoma', 'Hipertensión secundaria de causa endocrina', 'cuándo sospecharla, estudio y orden del tratamiento'],
    ['hipocalcemia', 'Hipocalcemia sintomática', 'QT largo, gluconato de calcio, magnesio, causa quirúrgica'] ] },
  'Diabetes y nutrición': { peso: 5, temas: [
    ['ehh', 'Estado hiperosmolar hiperglicémico', 'volumen primero, osmolaridad efectiva, descenso lento, gatillante'],
    ['cad', 'Cetoacidosis diabética', 'potasio, insulina, sueros, resolución y traslape'],
    ['pie-diabetico', 'Pie diabético infectado', 'gravedad, osteomielitis, isquemia, antibiótico y cirugía'],
    ['realimentacion', 'Síndrome de realimentación', 'fósforo, tiamina antes de glucosa, avance lento'],
    ['insulina-sala', 'Hiperglicemia en sala con corticoides', 'esquema basal y bolo, metas, evitar solo insulina de rescate'],
    ['cad-euglicemica', 'Cetoacidosis con glicemia casi normal por gliflozina', 'sospecha, cetonas, glucosa junto a insulina'] ] },
  Neurología: { peso: 5, temas: [
    ['hic', 'Hemorragia intracerebral', 'control de presión, reversión de anticoagulante, neurocirugía'],
    ['meningitis', 'Meningitis bacteriana', 'antibiótico antes de la TC, dexametasona, interpretación del líquido'],
    ['acv', 'ACV isquémico', 'hora de inicio, trombolisis, trombectomía'],
    ['estatus', 'Estado epiléptico', 'benzodiacepina en dosis completa, segunda línea, causa'],
    ['guillain-barre', 'Síndrome de Guillain-Barré', 'capacidad vital, punción, inmunoglobulina o plasmaféresis'],
    ['hsa', 'Hemorragia subaracnoidea', 'TC y punción, nimodipino, resangrado'],
    ['encefalitis', 'Encefalitis herpética', 'aciclovir de inmediato, líquido y resonancia'],
    ['miastenia', 'Crisis miasténica', 'falla respiratoria, fármacos prohibidos, inmunoglobulina'] ] },
  Nefrología: { peso: 5, temas: [
    ['hiponatremia', 'Hiponatremia hipotónica', 'síntomas, osmolaridad y sodio urinario, límite de corrección'],
    ['aki-prerrenal', 'Falla renal aguda por fármacos y deshidratación', 'sedimento, excreción de sodio, suspender fármacos, urgencia dialítica'],
    ['hiperkalemia', 'Hiperkalemia grave', 'calcio, insulina con glucosa, diálisis'],
    ['gn-rapida', 'Glomerulonefritis rápidamente progresiva', 'sedimento activo, serología, biopsia, corticoide precoz'],
    ['rabdomiolisis', 'Rabdomiolisis', 'CK, volumen, potasio y calcio'],
    ['nefrotico', 'Síndrome nefrótico con complicación trombótica', 'proteinuria, causa, anticoagulación'],
    ['acidosis-mixta', 'Trastorno ácido-base mixto', 'anión gap, compensación, intoxicaciones'],
    ['hipokalemia', 'Hipokalemia grave', 'ECG, magnesio, velocidad máxima de reposición'] ] },
  'Hemato-oncología': { peso: 5, temas: [
    ['neutropenia-febril', 'Neutropenia febril', 'antibiótico en una hora, MASCC, cuándo ampliar'],
    ['compresion-medular', 'Compresión medular por metástasis', 'dexametasona, resonancia, cirugía o radioterapia'],
    ['lisis-tumoral', 'Síndrome de lisis tumoral', 'potasio, fósforo, ácido úrico, rasburicasa'],
    ['anemia-hemolitica', 'Anemia hemolítica autoinmune', 'reticulocitos, Coombs, corticoide, transfundir si es vital'],
    ['ptt', 'Púrpura trombocitopénica trombótica', 'esquistocitos, plasmaféresis urgente, no transfundir plaquetas'],
    ['mieloma', 'Mieloma múltiple con falla renal e hipercalcemia', 'criterios CRAB, electroforesis, volumen'],
    ['tvp-cancer', 'Trombosis venosa profunda y cáncer', 'Wells, anticoagulante, duración'],
    ['leucemia-aguda', 'Leucemia aguda con leucostasis', 'frotis, coagulación, derivación urgente'] ] },
  Infecciosas: { peso: 4, temas: [
    ['urosepsis', 'Sepsis de foco urinario', 'cultivos, antibiótico en una hora, volumen, control del foco'],
    ['fasceitis', 'Fasceítis necrotizante', 'dolor desproporcionado, cirugía urgente, clindamicina'],
    ['vih-oportunista', 'Infección oportunista en VIH', 'neumonía por Pneumocystis o criptococo, CD4, cuándo partir antirretroviral'],
    ['hanta', 'Síndrome cardiopulmonar por hantavirus', 'exposición en Chile, hemoconcentración, soporte y traslado precoz'],
    ['bacteriemia-aureus', 'Bacteriemia por Staphylococcus aureus', 'eco cardíaca, hemocultivos de control, duración'],
    ['shock-toxico', 'Celulitis complicada con sepsis', 'gravedad, antibiótico empírico, foco drenable'] ] },
  Reumatología: { peso: 4, temas: [
    ['artritis-septica', 'Artritis séptica', 'punción articular antes del antibiótico, lavado, diferencial con gota'],
    ['lupus-nefritis', 'Lupus con nefritis', 'sedimento, complemento, biopsia, inmunosupresión'],
    ['arteritis-temporal', 'Arteritis de células gigantes', 'corticoide antes de la biopsia, riesgo visual'],
    ['vasculitis-anca', 'Vasculitis ANCA con hemorragia alveolar', 'síndrome riñón pulmón, corticoide en pulsos, soporte'],
    ['gota', 'Gota aguda en paciente con falla renal', 'cristales, elegir antiinflamatorio, no partir alopurinol sin plan'],
    ['crisis-esclerodermica', 'Crisis renal esclerodérmica', 'inhibidor de la ECA aunque suba la creatinina'] ] },
  Geriatría: { peso: 4, temas: [
    ['delirium', 'Delirium en persona mayor hospitalizada', 'CAM, buscar causa, medidas sin fármacos, evitar benzodiacepinas'],
    ['caida-sincope', 'Caída por síncope', 'síncope cardíaco, ortostatismo, fármacos, fractura'],
    ['polifarmacia', 'Reacción adversa por polifarmacia', 'conciliar fármacos, criterios de Beers, intoxicación por digoxina o litio'],
    ['neumonia-aspirativa', 'Neumonía aspirativa y disfagia', 'cobertura, evaluación de deglución, metas de cuidado'],
    ['hsd', 'Hematoma subdural crónico', 'cambio cognitivo, anticoagulante, neurocirugía'],
    ['deshidratacion-hipernatremia', 'Hipernatremia por deshidratación', 'déficit de agua, velocidad de corrección, causa'] ] },
};

/* Elige el próximo tema: el área más atrasada según su peso y, dentro de ella, el tema menos usado. */
export function proximoTema(casos, fuera = new Set()) {
  const suma = Object.values(TEMAS).reduce((a, t) => a + t.peso, 0), ultima = casos.at(-1)?.area;
  const areas = Object.entries(TEMAS).filter(([a, t]) => a !== ultima && t.temas.some(([k]) => !fuera.has(k)))
    .map(([a, t]) => [a, ((casos.length + 1) * t.peso) / suma - casos.filter((c) => c.area === a).length]).sort((x, y) => y[1] - x[1]);
  if (!areas.length) return null;
  const area = areas[0][0], usos = (k) => casos.filter((c) => c.tema === k).length;
  const [tema, nombre, foco] = TEMAS[area].temas.filter(([k]) => !fuera.has(k)).map((t, i) => [t, usos(t[0]), i]).sort((x, y) => x[1] - y[1] || x[2] - y[2])[0][0];
  return { area, tema, nombre, foco };
}
