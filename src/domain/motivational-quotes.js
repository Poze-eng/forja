/* ============================================================
   FORJA v1.2.1-beta.1 - Frases motivacionais
   Aditivo. Exposto em Forja.motivationalQuotes.random(locale).
   Minimo 30 frases por idioma (Spec V1.2.1).
   ============================================================ */
(function attachMotivationalQuotes(global) {
  const Forja = global.Forja || (global.Forja = {});

  const QUOTES = {
    "pt-BR": [
      "A consistência vence o talento todos os dias.",
      "Você não precisa ser extraordinário hoje, só presente.",
      "Cada série conta. Cada repetição soma.",
      "Disciplina é liberdade.",
      "O corpo aguenta o que a mente acredita.",
      "Treine o desconfortável, viva o impossível.",
      "Pequenos passos diários, grandes transformações anuais.",
      "Sua única competição é com quem você foi ontem.",
      "Não pare quando estiver cansado, pare quando terminar.",
      "Excelência é hábito, não evento.",
      "Quem treina, evolui. Quem desiste, regride.",
      "O peso é apenas resistência. Você é apenas força.",
      "Foco no processo. O resultado é consequência.",
      "Mais um treino, mais um degrau.",
      "Suor de hoje é orgulho de amanhã.",
      "A dor da disciplina é menor que a dor do arrependimento.",
      "Você está sendo forjado a cada repetição.",
      "Constância é mais valiosa que intensidade.",
      "O melhor projeto que você vai trabalhar é você mesmo.",
      "Cada gota de suor é uma promessa cumprida.",
      "Mente forte, corpo forte.",
      "Não treine para ser melhor que ninguém. Treine para ser melhor que ontem.",
      "Treinar é um privilégio, não uma obrigação.",
      "Sua versão futura está pedindo: continue.",
      "O ferro não negocia. Disciplina também não.",
      "Hoje você decide o corpo de amanhã.",
      "Não existe atalho. Existe método.",
      "Repetição constrói identidade.",
      "Cada treino é um voto na pessoa que você quer ser.",
      "Vai doer. Vai valer.",
      "Os fortes não desistem. Os fortes recomeçam.",
      "Pequenas vitórias geram grandes histórias.",
      "Comece. O resto se ajusta.",
    ],
    "en-US": [
      "Consistency beats talent every single day.",
      "You don't have to be extraordinary today, just present.",
      "Every set counts. Every rep adds up.",
      "Discipline is freedom.",
      "The body achieves what the mind believes.",
      "Train the uncomfortable, live the impossible.",
      "Small daily steps, big yearly transformations.",
      "Your only competition is who you were yesterday.",
      "Don't stop when you're tired, stop when you're done.",
      "Excellence is a habit, not an event.",
      "Those who train, evolve. Those who quit, regress.",
      "The weight is just resistance. You are just strength.",
      "Focus on the process. The result is a consequence.",
      "One more workout, one more step up.",
      "Today's sweat is tomorrow's pride.",
      "The pain of discipline is less than the pain of regret.",
      "You're being forged with every rep.",
      "Consistency is more valuable than intensity.",
      "The best project you'll ever work on is you.",
      "Every drop of sweat is a promise kept.",
      "Strong mind, strong body.",
      "Don't train to be better than anyone. Train to be better than yesterday.",
      "Training is a privilege, not an obligation.",
      "Your future self is asking: keep going.",
      "Iron doesn't negotiate. Neither does discipline.",
      "Today you decide tomorrow's body.",
      "There are no shortcuts. There is method.",
      "Repetition builds identity.",
      "Every workout is a vote for who you want to become.",
      "It will hurt. It will be worth it.",
      "The strong don't quit. The strong restart.",
      "Small wins build big stories.",
      "Just start. The rest adjusts.",
    ],
    "es-ES": [
      "La constancia vence al talento cada día.",
      "No necesitas ser extraordinario hoy, solo estar presente.",
      "Cada serie cuenta. Cada repetición suma.",
      "La disciplina es libertad.",
      "El cuerpo soporta lo que la mente cree.",
      "Entrena lo incómodo, vive lo imposible.",
      "Pequeños pasos diarios, grandes transformaciones anuales.",
      "Tu única competencia es quien fuiste ayer.",
      "No pares cuando estés cansado, para cuando termines.",
      "La excelencia es un hábito, no un evento.",
      "Quien entrena, evoluciona. Quien abandona, retrocede.",
      "El peso es solo resistencia. Tú eres solo fuerza.",
      "Concéntrate en el proceso. El resultado es consecuencia.",
      "Un entreno más, un escalón más.",
      "El sudor de hoy es el orgullo de mañana.",
      "El dolor de la disciplina es menor que el dolor del arrepentimiento.",
      "Te estás forjando en cada repetición.",
      "La constancia es más valiosa que la intensidad.",
      "El mejor proyecto en el que trabajarás eres tú mismo.",
      "Cada gota de sudor es una promesa cumplida.",
      "Mente fuerte, cuerpo fuerte.",
      "No entrenes para ser mejor que nadie. Entrena para ser mejor que ayer.",
      "Entrenar es un privilegio, no una obligación.",
      "Tu yo futuro te pide: continúa.",
      "El hierro no negocia. La disciplina tampoco.",
      "Hoy decides el cuerpo de mañana.",
      "No hay atajos. Hay método.",
      "La repetición construye identidad.",
      "Cada entreno es un voto por la persona que quieres ser.",
      "Va a doler. Va a valer.",
      "Los fuertes no abandonan. Los fuertes recomienzan.",
      "Pequeñas victorias construyen grandes historias.",
      "Solo empieza. El resto se ajusta.",
    ],
  };

  function listFor(locale) {
    const l = String(locale || "pt-BR");
    return QUOTES[l] || QUOTES["pt-BR"];
  }

  // Retorna 1 frase aleatoria. Seed opcional para teste deterministico.
  function random(locale, seedDayKey) {
    const list = listFor(locale);
    if (!list.length) return "";
    if (seedDayKey) {
      // hash simples para variar por dia/sessao
      let h = 0;
      const s = String(seedDayKey);
      for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return list[h % list.length];
    }
    return list[Math.floor(Math.random() * list.length)];
  }

  function count(locale) { return listFor(locale).length; }

  Forja.motivationalQuotes = { random, count, list: listFor };
})(window);
