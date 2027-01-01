import type { AppLanguage, QuizSet } from '../types/quiz';

export interface SampleChapter {
  id: string;
  label: string;
  labelEn: string;
  title: string;
  titleEn: string;
  pagesLabel: string;
  pagesLabelEn: string;
  description: string;
  descriptionEn: string;
  quiz: QuizSet;
  quizEn: QuizSet;
}

export const SAMPLE_CHAPTERS: SampleChapter[] = [
  {
    id: 'cellular-respiration',
    label: 'أحياء · الفصل 4',
    labelEn: 'Biology · Chapter 4',
    title: 'التنفس الخلوي وإنتاج ATP',
    titleEn: 'Cellular Respiration & ATP Synthesis',
    pagesLabel: '6 أسئلة · مختلط',
    pagesLabelEn: '6 questions · Mixed',
    description: 'التحلل السكري، دورة كريبس، الفسفرة التأكسدية، والتخمر اللاهوائي.',
    descriptionEn: 'Glycolysis, the citric acid cycle, electron transport, and anaerobic fermentation.',
    quiz: {
      id: 'sample-cellular-respiration-ar',
      title: 'التنفس الخلوي وإنتاج ATP',
      sourceType: 'sample',
      sourceFileName: 'chapter_04_cellular_respiration.pdf',
      summary:
        'يشرح كيف تحوّل الخلايا الغلوكوز إلى ATP عبر التحلل السكري ودورة كريبس والفسفرة التأكسدية والتخمر.',
      difficulty: 'intermediate',
      format: 'mixed',
      studyMode: 'instant',
      createdAt: '2027-01-01T12:00:00.000Z',
      questions: [
        {
          id: 'bio-q1',
          type: 'multiple_choice',
          prompt: 'أي مرحلة من التنفس الخلوي تحدث في السيتوبلازم وتعطي ربحاً صافياً قدره 2 ATP لكل غلوكوز؟',
          options: [
            'الفسفرة التأكسدية',
            'دورة كريبس (الستريك)',
            'التحلل السكري',
            'أكسدة البيروفات',
          ],
          correctAnswerIndex: 2,
          explanation:
            'يحدث التحلل السكري في السيتوبلازم ويقسم جزيء الغلوكوز إلى جزيئين من البيروفات منتجاً 2 ATP صافي و2 NADH دون حاجة للأكسجين.',
          sourceExcerpt:
            'يحدث التحلل السكري في السيتوبلازم، ويُنتج ربحاً صافياً مقداره 2 ATP و2 NADH دون اشتراط وجود الأكسجين.',
          pageRef: 'ص 2',
          topic: 'التحلل السكري',
        },
        {
          id: 'bio-q2',
          type: 'true_false',
          prompt: 'تستخدم دورة كريبس جزيء الأكسجين مباشرةً كأحد متفاعلاتها الكيميائية.',
          correctBoolean: false,
          explanation:
            'الأكسجين ليس متفاعلاً مباشراً داخل دورة كريبس، لكن الدورة تتوقف بدونه لأن نواقل الإلكترون NADH وFADH2 لا تُعاد أكسدتها دون سلسلة نقل الإلكترون.',
          sourceExcerpt:
            'رغم أن الأكسجين لا يشارك مباشرة في دورة كريبس، إلا أن الدورة تتوقف بدونه بسبب تعذر إعادة أكسدة نواقل الإلكترون.',
          pageRef: 'ص 4',
          topic: 'دورة كريبس',
        },
        {
          id: 'bio-q3',
          type: 'multiple_choice',
          prompt: 'ما الدور الأساسي لعملية التخمر عند غياب الأكسجين؟',
          options: [
            'ضخ البروتونات عبر الغشاء الخارجي',
            'إعادة توليد NAD+ ليستمر التحلل السكري',
            'إنتاج كميات كبيرة من FADH2',
            'تحويل البيروفات مباشرة إلى ماء وثاني أكسيد الكربون',
          ],
          correctAnswerIndex: 1,
          explanation:
            'لا يولّد التخمر طاقة ATP إضافية بنفسه؛ دوره الأساسي هو إعادة تحويل NADH إلى NAD+ ليستمر التحلل السكري في إنتاج كمية صغيرة من ATP.',
          sourceExcerpt:
            'عند ندرة الأكسجين، تعتمد الخلية على التخمر لإعادة توليد NAD+ حتى يواصل التحلل السكري عمله.',
          pageRef: 'ص 7',
          topic: 'التخمر',
        },
        {
          id: 'bio-q4',
          type: 'multiple_choice',
          prompt: 'أين تُضخ البروتونات لبناء التدرج الكهروكيميائي الذي يشغّل إنزيم ATP synthase؟',
          options: [
            'الحيز بين الغشائين',
            'السيتوبلازم',
            'الشبكة الإندوبلازمية',
            'حشوة الميتوكوندريا',
          ],
          correctAnswerIndex: 0,
          explanation:
            'تضخ سلسلة نقل الإلكترون البروتونات من الحشوة إلى الحيز بين الغشائين، وعودتها عبر ATP synthase تولّد الطاقة لإنتاج ATP.',
          sourceExcerpt:
            'يتم ضخ البروتونات إلى الحيز بين الغشائين لإنشاء تدرج كهروكيميائي يدفع إنزيم ATP synthase.',
          pageRef: 'ص 5',
          topic: 'الفسفرة التأكسدية',
        },
        {
          id: 'bio-q5',
          type: 'true_false',
          prompt: 'يتأكسد البيروفات إلى أسيتيل مرافق الإنزيم أ قبل دخوله دورة كريبس.',
          correctBoolean: true,
          explanation:
            'بعد دخول البيروفات إلى حشوة الميتوكوندريا، يتأكسد إلى أسيتيل مرافق الإنزيم أ ثم يدخل دورة كريبس.',
          sourceExcerpt:
            'داخل الحشوة يتأكسد البيروفات إلى أسيتيل مرافق الإنزيم أ قبل دخوله دورة كريبس.',
          pageRef: 'ص 3',
          topic: 'دورة كريبس',
        },
        {
          id: 'bio-q6',
          type: 'short_answer',
          prompt: 'بأسلوبك الخاص: لماذا تتوقف دورة كريبس إذا نفد الأكسجين؟',
          referenceAnswer:
            'لأن الأكسجين يستقبل الإلكترونات في نهاية سلسلة نقل الإلكترون، وبدونه لا يُعاد أكسدة NADH وFADH2 إلى NAD+ وFAD فتتوقف دورة كريبس.',
          keyPoints: [
            'سلسلة نقل الإلكترون لا تستطيع إعادة أكسدة النواقل',
            'تراكم NADH وFADH2 وعدم توفر NAD+ أو FAD',
          ],
          explanation:
            'تعتمد دورة كريبس بشكل غير مباشر على الأكسجين لاستمرارية تزويدها بنواقل الإلكترون المؤكسَدة.',
          sourceExcerpt:
            'رغم أن الأكسجين لا يشارك مباشرة في دورة كريبس، إلا أن الدورة تتوقف بدونه بسبب تعذر إعادة أكسدة نواقل الإلكترون.',
          pageRef: 'ص 4',
          topic: 'دورة كريبس',
        },
      ],
    },
    quizEn: {
      id: 'sample-cellular-respiration-en',
      title: 'Cellular Respiration & ATP Synthesis',
      sourceType: 'sample',
      sourceFileName: 'chapter_04_cellular_respiration.pdf',
      summary:
        'Explains how cells convert glucose into ATP across glycolysis, the citric acid cycle, oxidative phosphorylation, and fermentation.',
      difficulty: 'intermediate',
      format: 'mixed',
      studyMode: 'instant',
      createdAt: '2027-01-01T12:00:00.000Z',
      questions: [
        {
          id: 'bio-q1',
          type: 'multiple_choice',
          prompt: 'Which stage of cellular respiration occurs in the cytoplasm and yields a net gain of 2 ATP per glucose?',
          options: [
            'Oxidative phosphorylation',
            'Citric acid cycle',
            'Glycolysis',
            'Pyruvate oxidation',
          ],
          correctAnswerIndex: 2,
          explanation:
            'Glycolysis takes place in the cytoplasm, splits glucose into two pyruvate molecules, and produces a net gain of 2 ATP and 2 NADH without needing oxygen.',
          sourceExcerpt:
            'Glycolysis splits one six-carbon glucose molecule into two three-carbon pyruvate molecules, yielding a net gain of 2 ATP and 2 NADH without requiring oxygen.',
          pageRef: 'Page 2',
          topic: 'Glycolysis',
        },
        {
          id: 'bio-q2',
          type: 'true_false',
          prompt: 'The citric acid cycle uses molecular oxygen directly as one of its chemical substrates.',
          correctBoolean: false,
          explanation:
            'Oxygen is not a direct substrate, yet the cycle stalls without it because NADH and FADH2 cannot be re-oxidized by the electron transport chain.',
          sourceExcerpt:
            'Although oxygen does not directly participate in the citric acid cycle, the cycle halts without oxygen because electron carriers cannot be re-oxidized.',
          pageRef: 'Page 4',
          topic: 'Citric Acid Cycle',
        },
        {
          id: 'bio-q3',
          type: 'multiple_choice',
          prompt: 'What is the primary role of fermentation when oxygen is unavailable?',
          options: [
            'To pump protons across the outer membrane',
            'To regenerate NAD+ so glycolysis can continue',
            'To produce large quantities of FADH2',
            'To convert pyruvate directly into carbon dioxide and water',
          ],
          correctAnswerIndex: 1,
          explanation:
            'Fermentation regenerates NAD+ from NADH so glycolysis can keep producing a small supply of ATP.',
          sourceExcerpt:
            'When oxygen is scarce, cells rely on fermentation to regenerate NAD+ so glycolysis can continue producing small amounts of ATP.',
          pageRef: 'Page 7',
          topic: 'Fermentation',
        },
        {
          id: 'bio-q4',
          type: 'multiple_choice',
          prompt: 'Where are protons pumped to build the electrochemical gradient used by ATP synthase?',
          options: [
            'The intermembrane space',
            'The cytoplasm',
            'The endoplasmic reticulum',
            'The mitochondrial matrix',
          ],
          correctAnswerIndex: 0,
          explanation:
            'Protons are pumped into the intermembrane space; their return through ATP synthase powers ATP production.',
          sourceExcerpt:
            'Oxidative phosphorylation pumps protons into the intermembrane space to establish an electrochemical gradient that drives ATP synthase.',
          pageRef: 'Page 5',
          topic: 'Oxidative Phosphorylation',
        },
        {
          id: 'bio-q5',
          type: 'true_false',
          prompt: 'Pyruvate is oxidized into acetyl-CoA before entering the citric acid cycle.',
          correctBoolean: true,
          explanation:
            'After entering the matrix, pyruvate is oxidized to acetyl-CoA before entering the citric acid cycle.',
          sourceExcerpt:
            'Inside the matrix, pyruvate is oxidized to acetyl-CoA before entering the citric acid cycle.',
          pageRef: 'Page 3',
          topic: 'Citric Acid Cycle',
        },
        {
          id: 'bio-q6',
          type: 'short_answer',
          prompt: 'In your own words, why does the citric acid cycle stop if oxygen runs out?',
          referenceAnswer:
            'Without oxygen at the end of the electron transport chain, NADH and FADH2 cannot be re-oxidized to NAD+ and FAD, starving the citric acid cycle.',
          keyPoints: [
            'Electron transport chain cannot re-oxidize electron carriers',
            'NADH and FADH2 accumulate without regenerating NAD+ or FAD',
          ],
          explanation:
            'The cycle relies indirectly on oxygen to maintain a steady supply of oxidized electron carriers.',
          sourceExcerpt:
            'Although oxygen does not directly participate in the citric acid cycle, the cycle halts without oxygen because electron carriers cannot be re-oxidized.',
          pageRef: 'Page 4',
          topic: 'Citric Acid Cycle',
        },
      ],
    },
  },
  {
    id: 'memory-retrieval',
    label: 'علم نفس · الفصل 7',
    labelEn: 'Psychology · Chapter 7',
    title: 'تثبيت الذاكرة والاستدعاء النشط',
    titleEn: 'Memory Consolidation & Retrieval',
    pagesLabel: '5 أسئلة · اختيارات',
    pagesLabelEn: '5 questions · Multiple choice',
    description: 'الترميز، التكرار المتباعد، الاسترجاع النشط، وليش إعادة القراءة تخدعنا.',
    descriptionEn: 'Encoding, spacing effects, retrieval practice, and why rereading feels easier than recall.',
    quiz: {
      id: 'sample-memory-retrieval-ar',
      title: 'تثبيت الذاكرة والاستدعاء النشط',
      sourceType: 'sample',
      sourceFileName: 'chapter_07_memory_retrieval.pdf',
      summary:
        'يوضح لماذا يتفوق الاختبار الذاتي والتكرار المتباعد على إعادة القراءة السلبية في ترسيخ الفهم.',
      difficulty: 'foundational',
      format: 'multiple_choice',
      studyMode: 'instant',
      createdAt: '2027-01-01T12:00:00.000Z',
      questions: [
        {
          id: 'psy-q1',
          type: 'multiple_choice',
          prompt: 'شنو سبب "وهم الإتقان" عندما يعيد الطالب قراءة الفصل أكثر من مرة؟',
          options: [
            'كثرة الملاحظات تبطّئ القراءة',
            'الألفة وسهولة النص توحي بأننا نعرف المعلومة رغم عجزنا عن استدعائها',
            'الدماغ يحذف الجمل المكررة نهائياً',
            'التظليل يمسح روابط التذكر',
          ],
          correctAnswerIndex: 1,
          explanation:
            'التكرار السلبي يصنع ألفة مع الكلمات على الورق، وهذا يشعرك بأنك فاهم رغم صعوبة استرجاع الفكرة في الامتحان.',
          sourceExcerpt:
            'إعادة قراءة النص المألوف تولّد وهماً بالإتقان: الصفحة تبدو سهلة لكن الأفكار تختفي وقت الامتحان.',
          pageRef: 'ص 2',
          topic: 'وهم الإتقان',
        },
        {
          id: 'psy-q2',
          type: 'multiple_choice',
          prompt: 'ليش التباعد بين جلسات الدراسة يحسّن ثبات المعلومة؟',
          options: [
            'لأنه يمنع النسيان تماماً',
            'لأنه يسمح بنسيان جزئي يجعل الاستدعاء التالي أعمق وأقوى',
            'لأنه يقلل عدد الفصول المطلوبة',
            'لأنه يحوّل الذاكرة طويلة المدى إلى قصيرة',
          ],
          correctAnswerIndex: 1,
          explanation:
            'المباعدة تخلق صعوبة مفيدة: الدماغ يبذل جهداً أكبر لإعادة بناء المعلومة، فيثبت مسارها في الذاكرة.',
          sourceExcerpt:
            'التباعد بين الجلسات يسمح بنسيان جزئي مما يدفع الدماغ لترسيخ الذاكرة عند الاسترجاع التالي.',
          pageRef: 'ص 5',
          topic: 'التباعد الزمني',
        },
        {
          id: 'psy-q3',
          type: 'multiple_choice',
          prompt: 'أي فائدة مرتبطة مباشرة بتنويع المسائل (التداخل) أثناء التدريب؟',
          options: [
            'قراءة الفصول بسرعة مضاعفة',
            'حفظ أرقام الصفحات حرفياً',
            'تحسين القدرة على اختيار الطريقة الصحيحة دون الاعتماد على السياق فقط',
            'تجنّب الأسئلة الصعبة بالكامل',
          ],
          correctAnswerIndex: 2,
          explanation:
            'خلط أنماط الأسئلة يدرّبك على التمييز بين المفاهيم واختيار الاستراتيجية المناسبة في الامتحان الحقيقي.',
          sourceExcerpt:
            'تداخل المسائل المتقاربة يحسّن التمييز ويساعد المتعلم على اختيار الاستراتيجية المناسبة.',
          pageRef: 'ص 6',
          topic: 'التداخل والتنويع',
        },
        {
          id: 'psy-q4',
          type: 'multiple_choice',
          prompt: 'أي عادة دراسية تقوّي مسارات الذاكرة طويلة المدى بشكل أكبر؟',
          options: [
            'التظليل بلونين مختلفين',
            'سماع الفصل بسرعة مضاعفة',
            'إعادة قراءة الملخص فور الانتهاء',
            'اختبار نفسك بدون النظر للمصدر',
          ],
          correctAnswerIndex: 3,
          explanation:
            'الاستدعاء النشط يجبرك على بناء الإجابة من ذاكرتك بدلاً من مجرد التعرف عليها أمامك.',
          sourceExcerpt:
            'الاسترجاع النشط يقوّي مسارات الذاكرة بشكل أكبر بكثير من القراءة السلبية أو التظليل.',
          pageRef: 'ص 1',
          topic: 'الاسترجاع النشط',
        },
        {
          id: 'psy-q5',
          type: 'multiple_choice',
          prompt: 'بحسب الفصل، بقاء المعلومة لفترة طويلة يعتمد بشكل أساسي على:',
          options: [
            'عدد الدقائق التي تقضيها أمام الكتاب',
            'مدى نشاطك في إعادة بناء المعلومة واستدعائها',
            'نوع الخط المستخدم في الصفحة',
            'إنهاء الفصل بجلسة واحدة متواصلة',
          ],
          correctAnswerIndex: 1,
          explanation:
            'الذاكرة القوية تتشكل عبر الاسترجاع وإعادة البناء النشط وليس عدد مرات النظر للصفحة.',
          sourceExcerpt:
            'الاحتفاظ طويل المدى يعتمد على مدى نشاطك في إعادة بناء المادة وليس عدد مرات قراءتها.',
          pageRef: 'ص 1',
          topic: 'الاسترجاع النشط',
        },
      ],
    },
    quizEn: {
      id: 'sample-memory-retrieval-en',
      title: 'Memory Consolidation & Retrieval',
      sourceType: 'sample',
      sourceFileName: 'chapter_07_memory_retrieval.pdf',
      summary:
        'Examines why active testing, spaced repetition, and interleaving outperform passive rereading for durable learning.',
      difficulty: 'foundational',
      format: 'multiple_choice',
      studyMode: 'instant',
      createdAt: '2027-01-01T12:00:00.000Z',
      questions: [
        {
          id: 'psy-q1',
          type: 'multiple_choice',
          prompt: 'What causes the "illusion of competence" when students repeatedly reread a chapter?',
          options: [
            'Excessive note-taking slows down reading speed',
            'Fluency and familiarity make text feel known even when it cannot be recalled',
            'The hippocampus blocks duplicate sentences from encoding',
            'Highlighting permanently erases retrieval cues',
          ],
          correctAnswerIndex: 1,
          explanation:
            'Familiarity on the page feels like mastery even when a learner cannot retrieve the ideas without cues.',
          sourceExcerpt:
            'When students reread fluent text, familiarity produces an illusion of competence.',
          pageRef: 'Page 2',
          topic: 'Illusion of Competence',
        },
        {
          id: 'psy-q2',
          type: 'multiple_choice',
          prompt: 'Why does spacing study sessions over days improve memory consolidation?',
          options: [
            'It prevents any forgetting from ever happening',
            'It allows slight forgetting so subsequent recall requires more effortful reconstruction',
            'It reduces the total number of chapters you must read',
            'It replaces long-term memory with working memory',
          ],
          correctAnswerIndex: 1,
          explanation:
            'Modest forgetting forces deeper retrieval on the next attempt, strengthening the memory trace.',
          sourceExcerpt:
            'Spacing study sessions introduces desirable difficulty, allowing partial forgetting so the brain consolidates stronger traces.',
          pageRef: 'Page 5',
          topic: 'Spacing Effect',
        },
        {
          id: 'psy-q3',
          type: 'multiple_choice',
          prompt: 'Which benefit is specifically linked to interleaving related problem types?',
          options: [
            'Reading chapters twice as fast',
            'Memorizing page numbers verbatim',
            'Improving the ability to choose the right strategy rather than relying on context cues',
            'Avoiding difficult concepts entirely',
          ],
          correctAnswerIndex: 2,
          explanation:
            'Mixing problem types builds discrimination and strategy selection.',
          sourceExcerpt:
            'Interleaving related problem types improves discrimination and strategy selection.',
          pageRef: 'Page 6',
          topic: 'Interleaving',
        },
        {
          id: 'psy-q4',
          type: 'multiple_choice',
          prompt: 'Which study habit most strongly builds accessible long-term memory pathways?',
          options: [
            'Highlighting key definitions in two colors',
            'Listening to the chapter at double speed while browsing',
            'Rereading the summary paragraph immediately after finishing',
            'Testing yourself without looking back at the source',
          ],
          correctAnswerIndex: 3,
          explanation:
            'Active retrieval strengthens memory far more than passive recognition.',
          sourceExcerpt:
            'Retrieval practice—testing yourself without looking at the source—strengthens memory pathways.',
          pageRef: 'Page 1',
          topic: 'Retrieval Practice',
        },
        {
          id: 'psy-q5',
          type: 'multiple_choice',
          prompt: 'According to the chapter, long-term retention depends primarily on:',
          options: [
            'Total minutes spent staring at the textbook',
            'How actively you reconstruct the material',
            'Whether the font is serif or sans-serif',
            'Reading the chapter in a single uninterrupted sitting',
          ],
          correctAnswerIndex: 1,
          explanation:
            'Active reconstruction outperforms passive exposure.',
          sourceExcerpt:
            'Long-term retention depends less on how many times you encounter material and more on how actively you reconstruct it.',
          pageRef: 'Page 1',
          topic: 'Retrieval Practice',
        },
      ],
    },
  },
];

export function getLocalizedSample(sample: SampleChapter, lang: AppLanguage) {
  return {
    label: lang === 'ar' ? sample.label : sample.labelEn,
    title: lang === 'ar' ? sample.title : sample.titleEn,
    pagesLabel: lang === 'ar' ? sample.pagesLabel : sample.pagesLabelEn,
    description: lang === 'ar' ? sample.description : sample.descriptionEn,
    quiz: lang === 'ar' ? sample.quiz : sample.quizEn,
  };
}
