import type { AppLanguage, Difficulty, QuestionFormat } from '../types/quiz';
import type { QualityPreset } from '../types/safahati';

export function getDifficultyLabel(difficulty: Difficulty, lang: AppLanguage): string {
  if (lang === 'ar') {
    if (difficulty === 'foundational') return 'أساسي';
    if (difficulty === 'mastery') return 'احترافي';
    return 'متوسط';
  }
  if (difficulty === 'foundational') return 'Foundational';
  if (difficulty === 'mastery') return 'Mastery';
  return 'Intermediate';
}

export function getFormatLabel(format: QuestionFormat, lang: AppLanguage): string {
  if (lang === 'ar') {
    switch (format) {
      case 'multiple_choice':
        return 'اختيارات';
      case 'true_false':
        return 'صح وخطأ';
      case 'short_answer':
        return 'إجابة قصيرة';
      case 'mixed':
        return 'مختلط';
    }
  }
  switch (format) {
    case 'multiple_choice':
      return 'Multiple choice';
    case 'true_false':
      return 'True or false';
    case 'short_answer':
      return 'Short answer';
    case 'mixed':
      return 'Mixed';
  }
}

export function getPresetLabel(preset: QualityPreset, lang: AppLanguage): string {
  if (lang === 'ar') {
    switch (preset) {
      case 'original':
        return 'أصلية';
      case 'high':
        return 'عالية';
      case 'balanced':
        return 'متوازنة';
      case 'small':
        return 'صغيرة';
    }
  }
  switch (preset) {
    case 'original':
      return 'Original';
    case 'high':
      return 'High';
    case 'balanced':
      return 'Balanced';
    case 'small':
      return 'Small';
  }
}

export const UI_COPY = {
  ar: {
    brand: 'ChapterCheck - فحص الفصل',
    brandShort: 'فحص الفصل',
    navNewQuiz: 'اختبار جديد',
    navSafahati: 'صفحاتي PDF',
    navLibrary: 'المكتبة',
    navHowItWorks: 'شلون يشتغل',
    langSwitch: 'English',
    darkModeLabel: 'تفعيل الوضع الداكن',
    lightModeLabel: 'تفعيل الوضع الفاتح',
    accentCycleLabel: (current: 'blue' | 'green' | 'yellow', next: 'blue' | 'green' | 'yellow') => {
      const names = { blue: 'الأزرق', green: 'الأخضر', yellow: 'الأصفر' };
      return `لون الثيم: ${names[current]} — اضغط للتبديل إلى ${names[next]}`;
    },
    headerUpload: 'رفع PDF',
    privacyNote: 'ملفاتك تبقى في متصفحك، وتنحذف بعد المعالجة',

    heroKicker: 'اختبر فهمك بعد كل فصل',
    heroTitle: 'اختبر نفسك بعد كل فصل، وشوف شنو بقى براسك فعلاً',
    heroSubtitle:
      'ارفع ملف PDF للفصل أو الصق النص. نولد لك أسئلة مرتبطة بالصفحات مع الشرح، ومراجعة فورية للأخطاء.',
    tabUploadPdf: 'رفع PDF',
    tabPasteText: 'لصق نص',
    dropPromptPrefix: 'اسحب ملف PDF هنا، أو',
    browseFiles: 'تصفح الملفات',
    dropHint: 'ملفات PDF لحد 15 MB · فصول كتب، ملازم، أو أوراق بحثية',
    fileReadyHint: 'جاهز لتوليد الاختبار',
    replaceFile: 'استبدال',
    removeFileAria: 'حذف الملف',
    textAreaLabel: 'نص الفصل أو الملاحظات',
    textAreaPlaceholder: 'الصق هنا الفصل أو المقطع اللي خلصت قراءته…',
    textMinHint: 'الحد الأدنى 120 حرف',
    charsLabel: 'حرف',
    magicReadyBanner: 'الملف جاهز! هسه اختار الإعدادات واضغط توليد الاختبار',
    magicReadySub: 'تم تحويل صفحاتك وإرفاق ملف PDF تلقائياً بالأعلى.',
    shortcutsHintPrefix: 'اختصارات لوحة المفاتيح أثناء الاختبار:',
    shortcutsHintBody: '1–4 للاختيارات، T / F لصح وخطأ، Enter للتحقق أو المتابعة.',

    settingsTitle: 'إعدادات الاختبار',
    settingsSubtitle: 'اختر عدد الأسئلة والصعوبة ونوع الأسئلة.',
    chapterTitleLabel: 'عنوان الفصل (اختياري)',
    chapterTitlePlaceholder: 'يُكتشف تلقائياً من PDF أو النص',
    questionCountLabel: 'عدد الأسئلة',
    difficultyLabel: 'الصعوبة',
    formatLabel: 'نوع الأسئلة',
    studyModeLabel: 'وقت ظهور التصحيح',
    studyInstant: 'تصحيح فوري',
    studyExam: 'وضع الامتحان',
    answerDisplayLabel: 'طريقة عرض الإجابات',
    answerDisplayText: 'نص',
    answerDisplayVoice: 'رسالة صوتية',
    generateBtn: 'توليد الاختبار',
    citationHint: 'كل سؤال يذكر الجملة الأصلية ورقم الصفحة من ملفك.',

    // Voice answer player
    voiceMessageLabel: 'رسالة صوتية',
    voicePlayAria: 'تشغيل الإجابة الصوتية',
    voicePauseAria: 'إيقاف مؤقت',
    voiceReplayAria: 'إعادة التشغيل',
    voiceStopAria: 'إيقاف',
    voiceSettingsAria: 'إعدادات الصوت واللغة',
    voiceLangLabel: 'لغة القراءة',
    voiceSelectLabel: 'الصوت',
    voiceAutoDefault: 'الصوت التلقائي',
    voiceNoVoicesForLang: 'لا يوجد صوت مثبت لهذه اللغة — سيتم استخدام صوت المتصفح الافتراضي',
    voiceUnsupportedNote: 'القراءة الصوتية غير مدعومة في هذا المتصفح، يمكنك قراءة الإجابة النصية بالأسفل.',
    voicePlaybackErrorNote: 'تعذر تشغيل الصوت (تأكد من أن الصوت غير مكتوم). الإجابة النصية متاحة بالأسفل.',
    voiceReadAnswerBtn: 'استمع للإجابة',
    voiceHidePlayerBtn: 'إخفاء المشغّل',

    // Voice answer recorder (user speaking their answer)
    voiceAnswerBtn: 'أجب بصوتك',
    voiceAnswerShortHint: 'اضغط المايك وسجّل إجابتك بصوتك، وراح نحوّلها لنص تلقائياً (وتقدر تعدّلها قبل التصحيح).',
    voiceAnswerChoiceHint: 'تقدر تنطق رقم/حرف الخيار أو نصه بصوتك (مثل: "C" أو "التحلل السكري").',
    voiceAnswerBoolHint: 'تقدر تقول "صح" أو "خطأ" بصوتك.',
    voiceRecordingLabel: 'جاري التسجيل… تكلّم الآن',
    voiceStopAndSendBtn: 'إيقاف وتحويل لنص',
    voiceCancelRecBtn: 'إلغاء',
    voiceTranscribingLabel: 'جاري تحويل صوتك لنص…',
    voiceClearRecAria: 'حذف التسجيل',
    voicePreviewLabel: 'تسجيلك الصوتي',
    voiceHeardPrefix: 'سمعنا:',
    voiceNoMatchHint: 'ما قدرنا نطابق الصوت مع خيار محدد — حاول مرة ثانية أو اختر يدوياً.',
    voiceEmptyError: 'ما سمعنا صوت واضح، حاول تتكلم أقرب للمايك وأعد المحاولة.',
    voiceUnsupportedRecNote: 'التسجيل الصوتي غير مدعوم في هذا المتصفح — يمكنك الكتابة أو الاختيار يدوياً.',
    voiceMicDeniedError: 'تم رفض إذن المايكروفون. اسمح بالوصول للمايك من إعدادات المتصفح أو جاوب بالكتابة.',
    voiceNoMicError: 'لم يتم العثور على مايكروفون متصل بهذا الجهاز.',
    voiceRecFailedError: 'تعذّر بدء التسجيل الصوتي. حاول مرة ثانية أو جاوب يدوياً.',
    voiceTranscribeFallbackNote: 'تم استخدام التعرّف الصوتي السريع من المتصفح لأن التحويل الخلفي غير متاح حالياً.',

    needPdfError: 'ارفع ملف PDF أولاً، أو استخدم أداة صفحاتي PDF بالأسفل لتحويل صور دفترك.',
    needTextError: 'الصق نص الفصل قبل توليد الاختبار.',

    // Sample chapters
    samplesTitle: 'جرّب فصل جاهز',
    samplesSubtitle: 'ما عندك ملف حالياً؟ اختبر نفسك فوراً على أحد الفصول التجريبية.',
    samplePreviewPrefix: 'معاينة فورية',
    startSampleBtn: 'ابدأ الاختبار التجريبي',

    // How it works
    howTitle: 'مصمم للحظة اللي تسد بيها الفصل',
    step1Title: 'ارفع PDF أو صوّر دفترك',
    step1Body:
      'ارفع ملف الفصل مباشرة أو استخدم أداة صفحاتي بالأسفل لتحويل صور دفترك إلى PDF وإرسالها فوراً.',
    step2Title: 'جاوب بدون ما ترجع للصفحة',
    step2Body:
      'تدرّب بأسئلة اختيارات وصح وخطأ وإجابة قصيرة. اختر التصحيح الفوري أو وضع الامتحان.',
    step3Title: 'راجع أخطاءك من المصدر الأصلي',
    step3Body:
      'كل إجابة مربوطة بشرح واضح واقتباس من الصفحة الأصلية، وتقدر تعيد الأسئلة اللي أخطأت بيها فقط.',

    // Generating
    genPreparing: 'نجهز اختبار الفصل',
    genHint: 'الفصول الطويلة عادةً تاخذ 10–25 ثانية للقراءة الدقيقة.',
    genCancel: 'إلغاء',
    genStages: [
      'نقرأ صفحات الفصل بتركيز…',
      'نحدد الأفكار والمفاهيم الأساسية…',
      'نكتب الأسئلة مع مصادر الصفحات…',
      'نرتّب الشرح والخيارات…',
    ],

    // Quiz Player
    questionOf: (i: number, t: number) => `سؤال ${i} من ${t}`,
    exitQuiz: 'خروج',
    flag: 'تعليم',
    flagged: 'معلّم',
    yourResponse: 'إجابتك',
    shortPlaceholder: 'اكتب إجابة مختصرة بأسلوبك…',
    examShortNote: 'سيتم تصحيح إجابتك المكتوبة عند إنهاء الاختبار.',
    correct: 'إجابة صحيحة',
    incorrect: 'إجابة خاطئة',
    yourChoice: 'اختيارك',
    trueLabel: 'صح',
    falseLabel: 'خطأ',
    scoreLabel: 'الدرجة',
    missedPoints: 'نقاط ناقصة:',
    modelAnswer: 'الإجابة النموذجية:',
    viewSource: 'عرض الاقتباس من المصدر',
    hideSource: 'إخفاء الاقتباس',
    previous: 'السابق',
    skip: 'تخطي',
    skipFinish: 'تخطي وإنهاء',
    checkAnswer: 'تحقق من الإجابة',
    checking: 'جاري التصحيح…',
    nextQuestion: 'السؤال التالي',
    finishQuiz: 'إنهاء الاختبار',
    answeredCount: (a: number, t: number) => `تمت الإجابة على ${a} من ${t}`,

    // Results
    retryMissed: (n: number) => `إعادة الأخطاء (${n})`,
    retakeQuiz: 'إعادة الاختبار',
    newChapter: 'فصل جديد',
    skipped: 'متروك',
    accuracyByTopic: 'الدقة حسب الموضوع',
    savedToLibrary: 'محفوظ في المكتبة',
    reviewTitle: 'مراجعة الأسئلة',
    filterAll: (n: number) => `الكل (${n})`,
    filterMissed: (n: number) => `الأخطاء (${n})`,
    filterCorrect: (n: number) => `الصحيحة (${n})`,
    filterFlagged: (n: number) => `المعلّمة (${n})`,
    noFilterMatch: 'لا توجد أسئلة تطابق هذا الفلتر.',
    yourAnswerLabel: 'إجابتك:',
    expectedAnswerLabel: 'الإجابة الصحيحة:',
    explainFurther: 'اشرح أكثر',
    loadingExplain: 'جاري الشرح…',
    deeperExplainTitle: 'شرح أعمق',
    scoreHeadlineHigh: 'استيعاب ممتاز لهذا الفصل!',
    scoreHeadlineMid: 'فهم جيد — مراجعة الأخطاء بسرعة راح تثبت المعلومات.',
    scoreHeadlineLow: 'بداية ممتازة لمعرفة نقاط الضعف. راجع الاقتباسات وجرّب مرة ثانية.',

    // Library
    libraryTitle: 'مكتبة الفصول',
    librarySubtitle: 'سجل اختباراتك ودرجاتك محفوظ محلياً داخل متصفحك.',
    newChapterQuiz: 'اختبار فصل جديد',
    emptyLibraryTitle: 'ما عندك اختبارات مكتملة بعد',
    emptyLibraryBody:
      'بعد ما تخلص قراءة فصل، ارفعه أو حول صوره بالأسفل وأكمل أول اختبار. كل محاولة تنحفظ هنا للمراجعة والإعادة.',
    startFirstQuiz: 'ابدأ أول اختبار',
    chaptersQuizzed: 'فصول اختبرتها',
    questionsAnswered: 'أسئلة محلولة',
    avgAccuracy: 'متوسط الدقة',
    searchPlaceholder: 'ابحث بعنوان الفصل…',
    libFilterAll: 'الكل',
    libFilterNeeds: 'تحتاج مراجعة',
    libFilterMastered: 'متقَنة',
    noSearchMatch: 'لا توجد فصول تطابق بحثك.',
    reviewBtn: 'مراجعة',
    retakeBtn: 'إعادة',
    deleteAria: 'حذف',

    // Safahati PDF section
    safahatiTitle: 'عندك صور دفتر وتريد تحولها PDF أولاً؟',
    safahatiSubtitle:
      'صور صفحات دفترك أو كتابك بالموبايل، حولها إلى PDF، وبعدين دزها مباشرة لمولد الاختبار اللي فوق.',
    catalogTitle: 'كتالوج الصفحات',
    clearAll: 'مسح الكل',
    addImages: 'إضافة صور',
    addBlankPage: 'صفحة فارغة',
    insertBlankStart: 'إدراج صفحة فارغة في البداية',
    insertBlankBetween: (a: number, b: number) => `إدراج صفحة فارغة بين ${a} و ${b}`,
    docSettingsTitle: 'إعدادات المستند',
    docSettingsToggle: 'إعدادات المستند وضغط الحجم',
    pdfFileNameLabel: 'اسم ملف PDF',
    pdfFileNamePlaceholder: 'دفتر_الفصل',
    qualityAndSizeTitle: 'الجودة وضغط الحجم',
    originalSizeLabel: 'الحجم الأصلي',
    savingsLabel: (pct: number) => `توفير ${pct}%`,
    noSavingsLabel: 'بدون تقليص',
    qualityPercentLabel: 'نسبة جودة الصورة',
    maxResolutionLabel: 'الحد الأقصى لدقة الضلع الأطول',
    maxResOriginal: 'أصلية بدون تصغير',
    maxResPx: (px: number) => `${px} بكسل`,
    pageLabel: 'صفحة',
    blankPageTitle: 'صفحة فارغة',
    blankPageMeta: 'ورقة بيضاء · A4',
    rotateBtn: 'تدوير',
    duplicateBtn: 'تكرار',
    deleteBtn: 'حذف',
    moveUpAria: 'تحريك للأعلى',
    moveDownAria: 'تحريك للأسفل',
    exportPdfBtn: 'تصدير PDF',
    exportingPdfBtn: 'جاري التصدير…',
    magicSendBtn: 'حول وأرسل لمولد الاختبار ↑',
    magicSendingBtn: 'جاري تحويل وإرسال PDF…',
    emptyCatalogTitle: 'أضف صور صفحات دفترك أو كتابك',
    emptyCatalogBody:
      'اضغط "إضافة صور" لاختيار صور من الموبايل أو الكمبيوتر، أو اسحبها هنا. تقدر ترتب الصفحات، تدورها، وتضغط حجمها قبل الإرسال.',
    pagesSummary: (total: number, images: number, blanks: number, estSize: string) =>
      `${total} ${total === 1 ? 'صفحة' : 'صفحات'} · ${images} ${images === 1 ? 'صورة' : 'صور'} · ${blanks} فارغة · ~${estSize}`,
    needPagesError: 'أضف صورة واحدة أو صفحة على الأقل قبل التحويل.',
    pdfExportedNote: 'تم تنزيل ملف PDF بنجاح.',
    loadSamplePhotosBtn: 'إضافة صور تجريبية',

    footerLeft: 'ChapterCheck - فحص الفصل',
    footerRight: 'ملفاتك تبقى في متصفحك، وتنحذف بعد المعالجة',
  },

  en: {
    brand: 'ChapterCheck',
    brandShort: 'ChapterCheck',
    navNewQuiz: 'New Quiz',
    navSafahati: 'Safahati PDF',
    navLibrary: 'Library',
    navHowItWorks: 'How It Works',
    langSwitch: 'عربي',
    darkModeLabel: 'Switch to dark mode',
    lightModeLabel: 'Switch to light mode',
    accentCycleLabel: (current: 'blue' | 'green' | 'yellow', next: 'blue' | 'green' | 'yellow') => {
      const names = { blue: 'Blue', green: 'Green', yellow: 'Yellow' };
      return `Accent color: ${names[current]} — click for ${names[next]}`;
    },
    headerUpload: 'Upload PDF',
    privacyNote: 'Your files stay in your browser and are deleted after processing',

    heroKicker: 'Active recall from your reading',
    heroTitle: 'Test what actually stuck after every chapter.',
    heroSubtitle:
      'Upload a chapter PDF or paste an excerpt. Generate grounded quiz questions with page citations, clear explanations, and instant mistake review.',
    tabUploadPdf: 'Upload PDF',
    tabPasteText: 'Paste Text',
    dropPromptPrefix: 'Drop your chapter PDF here, or',
    browseFiles: 'browse files',
    dropHint: 'PDF documents up to 15 MB · Chapters, notes, or research papers',
    fileReadyHint: 'Ready to generate quiz',
    replaceFile: 'Replace',
    removeFileAria: 'Remove file',
    textAreaLabel: 'Chapter text or reading notes',
    textAreaPlaceholder: 'Paste the chapter section or notes you just finished reading…',
    textMinHint: 'Minimum 120 characters',
    charsLabel: 'characters',
    magicReadyBanner: 'File ready! Now pick your settings and click Generate quiz',
    magicReadySub: 'Your pages were converted to PDF and attached directly above.',
    shortcutsHintPrefix: 'Quiz keyboard shortcuts:',
    shortcutsHintBody: '1–4 for options, T / F for true or false, Enter to check or continue.',

    settingsTitle: 'Quiz settings',
    settingsSubtitle: 'Tune question count, difficulty, and format.',
    chapterTitleLabel: 'Chapter title (optional)',
    chapterTitlePlaceholder: 'Auto-detected from PDF or text',
    questionCountLabel: 'Questions',
    difficultyLabel: 'Difficulty',
    formatLabel: 'Question format',
    studyModeLabel: 'Feedback timing',
    studyInstant: 'Instant feedback',
    studyExam: 'Exam mode',
    answerDisplayLabel: 'Answer display',
    answerDisplayText: 'Text',
    answerDisplayVoice: 'Voice message',
    generateBtn: 'Generate quiz',
    citationHint: 'Every question cites the exact sentence and page from your chapter.',

    // Voice answer player
    voiceMessageLabel: 'Voice message',
    voicePlayAria: 'Play voice answer',
    voicePauseAria: 'Pause voice answer',
    voiceReplayAria: 'Replay voice answer',
    voiceStopAria: 'Stop voice answer',
    voiceSettingsAria: 'Voice and language settings',
    voiceLangLabel: 'Reading language',
    voiceSelectLabel: 'Voice',
    voiceAutoDefault: 'Automatic voice',
    voiceNoVoicesForLang: 'No installed voice for this language — using browser default',
    voiceUnsupportedNote: 'Voice playback is not supported in this browser. Read the text answer below instead.',
    voicePlaybackErrorNote: 'Could not start voice playback (check if muted). The text answer remains available below.',
    voiceReadAnswerBtn: 'Listen to answer',
    voiceHidePlayerBtn: 'Hide player',

    // Voice answer recorder (user speaking their answer)
    voiceAnswerBtn: 'Answer by voice',
    voiceAnswerShortHint: 'Tap the mic and speak your answer. It will be transcribed automatically so you can edit or check it.',
    voiceAnswerChoiceHint: 'You can speak the option letter or wording (e.g. "C" or the answer text).',
    voiceAnswerBoolHint: 'You can say "True" or "False" aloud.',
    voiceRecordingLabel: 'Recording… speak now',
    voiceStopAndSendBtn: 'Stop & transcribe',
    voiceCancelRecBtn: 'Cancel',
    voiceTranscribingLabel: 'Transcribing your voice…',
    voiceClearRecAria: 'Delete recording',
    voicePreviewLabel: 'Your voice recording',
    voiceHeardPrefix: 'Heard:',
    voiceNoMatchHint: 'Could not match your voice to a specific option — try again or tap an option.',
    voiceEmptyError: 'No clear speech was detected. Try speaking closer to the mic.',
    voiceUnsupportedRecNote: 'Voice recording is not supported in this browser — type or tap your answer instead.',
    voiceMicDeniedError: 'Microphone access was denied. Allow mic permission in your browser or answer manually.',
    voiceNoMicError: 'No microphone was found on this device.',
    voiceRecFailedError: 'Could not start recording. Please try again or answer manually.',
    voiceTranscribeFallbackNote: 'Used your browser speech recognition because server transcription was unavailable.',

    needPdfError: 'Upload a PDF first, or use Safahati PDF below to convert notebook photos.',
    needTextError: 'Paste chapter text before generating a quiz.',

    samplesTitle: 'Try a sample chapter',
    samplesSubtitle: 'No PDF handy? Start a pre-built chapter quiz immediately.',
    samplePreviewPrefix: 'Instant preview',
    startSampleBtn: 'Start sample quiz',

    howTitle: 'Built for the moment you close the chapter',
    step1Title: 'Upload a PDF or snap notebook pages',
    step1Body:
      'Upload your chapter PDF directly, or use Safahati PDF below to turn phone photos into one PDF and send it right up.',
    step2Title: 'Answer without glancing back',
    step2Body:
      'Practice with multiple choice, true/false, or short-answer prompts using Instant Feedback or Exam Mode.',
    step3Title: 'Drill weak spots from the source',
    step3Body:
      'Every answer pairs an explanation with the original excerpt and page citation, plus one-click retry for missed questions.',

    genPreparing: 'Preparing your chapter quiz',
    genHint: 'Longer chapters typically take 10–25 seconds to read carefully.',
    genCancel: 'Cancel',
    genStages: [
      'Reading through your chapter pages…',
      'Mapping core ideas and key terms…',
      'Writing questions with source citations…',
      'Polishing explanations and distractors…',
    ],

    questionOf: (i: number, t: number) => `Question ${i} of ${t}`,
    exitQuiz: 'Exit quiz',
    flag: 'Flag',
    flagged: 'Flagged',
    yourResponse: 'Your response',
    shortPlaceholder: 'Write a concise answer in your own words…',
    examShortNote: 'Your written response will be checked when you finish the quiz.',
    correct: 'Correct',
    incorrect: 'Incorrect',
    yourChoice: 'Your choice',
    trueLabel: 'True',
    falseLabel: 'False',
    scoreLabel: 'Score',
    missedPoints: 'Missed points:',
    modelAnswer: 'Model answer:',
    viewSource: 'View source excerpt',
    hideSource: 'Hide source excerpt',
    previous: 'Previous',
    skip: 'Skip',
    skipFinish: 'Skip & finish',
    checkAnswer: 'Check answer',
    checking: 'Checking…',
    nextQuestion: 'Next question',
    finishQuiz: 'Finish quiz',
    answeredCount: (a: number, t: number) => `${a} / ${t} answered`,

    retryMissed: (n: number) => `Retry missed (${n})`,
    retakeQuiz: 'Retake quiz',
    newChapter: 'New chapter',
    skipped: 'Skipped',
    accuracyByTopic: 'Accuracy by topic',
    savedToLibrary: 'Saved to Library',
    reviewTitle: 'Question review',
    filterAll: (n: number) => `All (${n})`,
    filterMissed: (n: number) => `Missed (${n})`,
    filterCorrect: (n: number) => `Correct (${n})`,
    filterFlagged: (n: number) => `Flagged (${n})`,
    noFilterMatch: 'No questions match this filter.',
    yourAnswerLabel: 'Your answer:',
    expectedAnswerLabel: 'Expected answer:',
    explainFurther: 'Explain further',
    loadingExplain: 'Loading explanation…',
    deeperExplainTitle: 'Deeper explanation',
    scoreHeadlineHigh: 'Strong recall on this chapter.',
    scoreHeadlineMid: 'Solid grasp — a quick pass on missed items will lock it in.',
    scoreHeadlineLow: 'Good diagnostic run. Review the excerpts below before retrying.',

    libraryTitle: 'Your chapter library',
    librarySubtitle: 'Past chapter quizzes and scores saved locally in this browser.',
    newChapterQuiz: 'New chapter quiz',
    emptyLibraryTitle: 'No quizzes completed yet',
    emptyLibraryBody:
      'Finish reading a chapter, upload its PDF or convert your notebook photos below, and complete your first quiz.',
    startFirstQuiz: 'Start your first quiz',
    chaptersQuizzed: 'Chapters quizzed',
    questionsAnswered: 'Questions answered',
    avgAccuracy: 'Average accuracy',
    searchPlaceholder: 'Search by chapter title…',
    libFilterAll: 'All',
    libFilterNeeds: 'Needs review',
    libFilterMastered: 'Mastered',
    noSearchMatch: 'No saved chapters match your search.',
    reviewBtn: 'Review',
    retakeBtn: 'Retake',
    deleteAria: 'Delete',

    safahatiTitle: 'Have notebook photos to turn into a PDF first?',
    safahatiSubtitle:
      'Snap pages from your notebook or textbook on your phone, turn them into a PDF, and send it straight to the quiz generator above.',
    catalogTitle: 'Pages catalog',
    clearAll: 'Clear all',
    addImages: 'Add images',
    addBlankPage: 'Blank page',
    insertBlankStart: 'Insert blank page at start',
    insertBlankBetween: (a: number, b: number) => `Insert blank page between ${a} and ${b}`,
    docSettingsTitle: 'Document settings',
    docSettingsToggle: 'Document & compression settings',
    pdfFileNameLabel: 'PDF file name',
    pdfFileNamePlaceholder: 'chapter_notes',
    qualityAndSizeTitle: 'Quality & compression',
    originalSizeLabel: 'Original size',
    savingsLabel: (pct: number) => `Save ${pct}%`,
    noSavingsLabel: 'Uncompressed',
    qualityPercentLabel: 'Image quality',
    maxResolutionLabel: 'Max long-edge resolution',
    maxResOriginal: 'Original (no resize)',
    maxResPx: (px: number) => `${px} px`,
    pageLabel: 'Page',
    blankPageTitle: 'Blank page',
    blankPageMeta: 'White page · A4',
    rotateBtn: 'Rotate',
    duplicateBtn: 'Duplicate',
    deleteBtn: 'Delete',
    moveUpAria: 'Move up',
    moveDownAria: 'Move down',
    exportPdfBtn: 'Export PDF',
    exportingPdfBtn: 'Exporting…',
    magicSendBtn: 'Convert & Send to Quiz Generator ↑',
    magicSendingBtn: 'Converting & sending PDF…',
    emptyCatalogTitle: 'Add photos of your notebook or book pages',
    emptyCatalogBody:
      'Click "Add images" to pick photos from your phone or computer, or drop them here. Reorder, rotate, and compress before sending.',
    pagesSummary: (total: number, images: number, blanks: number, estSize: string) =>
      `${total} ${total === 1 ? 'page' : 'pages'} · ${images} ${images === 1 ? 'image' : 'images'} · ${blanks} blank · ~${estSize}`,
    needPagesError: 'Add at least one image or page before converting.',
    pdfExportedNote: 'PDF downloaded successfully.',
    loadSamplePhotosBtn: 'Try sample pages',

    footerLeft: 'ChapterCheck',
    footerRight: 'Your files stay in your browser and are deleted after processing',
  },
} as const;
