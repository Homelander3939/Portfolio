// Text for work/consulting/. It lives outside site-copy.json because the admin API validates that
// file against the shape it started with, so a new field there needs a server update.
// Services, projects, jobs and certificates come from the shared profile.
const text = {
  en: {
    link: 'Agile coaching and AI consulting',
    title: 'Agile coaching and AI consulting',
    searchTitle: 'Agile Coaching & AI Consulting',
    description: 'Agile coach and AI consultant in Tbilisi, Georgia. Anania Devsurashvili helps teams fix delivery bottlenecks and test AI automation, working remotely on European hours.',
    lead: 'I help companies find where work gets stuck, then fix it with better delivery habits, a well-chosen AI tool or both.',
    signs: 'When to get in touch',
    deliverables: 'What I can do',
    evidence: 'Related experience',
    ai: [
      'People copy the same information between tools by hand.',
      'You have tried AI tools, but nobody can say what they changed.',
      'You want an assistant or agent, and you need clear checks on its work.'
    ],
    management: [
      'Releases wait for decisions, and nobody is sure who makes them.',
      'Teams depend on each other and find out about delays too late.',
      'Jira is full of tasks but doesn’t show where work gets stuck.'
    ],
    process: 'How a project runs',
    steps: [
      ['First conversation', 'You tell me what you’re working on and where it gets stuck. We choose one process or question to start with.'],
      ['Assessment', 'I look at how the work runs today with the people who do it. We agree on what to measure.'],
      ['Trial', 'We test the change on real work with one team before it goes any wider.'],
      ['Handover', 'We compare the result with the starting point. I document how it works and train the team that will run it.']
    ],
    questions: 'Common questions',
    where: 'Where do you work?',
    languages: 'Which languages do you speak?',
    roles: 'What kind of work are you open to?',
    rolesAnswer: 'Mostly consulting, project implementation and international collaborations. I also consider full-time roles when the fit is right.',
    qualifications: 'What are your Agile certifications?',
    contact: 'Discuss your project'
  },
  ka: {
    link: 'Agile ქოუჩინგი და AI კონსულტაცია',
    title: 'Agile ქოუჩინგი და AI კონსულტაცია',
    searchTitle: 'Agile ქოუჩინგი და AI კონსულტაცია',
    description: 'Agile ქოუჩი და AI კონსულტანტი თბილისში. ანანია დევსურაშვილი გუნდებს ეხმარება შეფერხებების აღმოფხვრასა და AI ავტომატიზაციის გამოცდაში, დისტანციურად, ევროპის დროით.',
    lead: 'კომპანიებს ვეხმარები იპოვონ, სად ფერხდება სამუშაო, და გამოასწორონ ეს უკეთესი პროცესით, სწორად შერჩეული AI ინსტრუმენტით ან ორივეთი.',
    signs: 'როდის მომმართოთ',
    deliverables: 'რისი გაკეთება შემიძლია',
    evidence: 'შესაბამისი გამოცდილება',
    ai: [
      'თანამშრომლებს ერთი და იგივე ინფორმაცია ხელით გადააქვთ ერთი სისტემიდან მეორეში.',
      'AI ინსტრუმენტები უკვე სცადეთ, მაგრამ ვერავინ ამბობს, რა შეიცვალა.',
      'გსურთ ასისტენტის ან აგენტის დანერგვა და გჭირდებათ მისი მუშაობის შემოწმების მკაფიო წესი.'
    ],
    management: [
      'რელიზები გადაწყვეტილებებს ელოდება და გაურკვეველია, ვინ იღებს მათ.',
      'გუნდები ერთმანეთზეა დამოკიდებული და დაგვიანების შესახებ გვიან იგებენ.',
      'Jira სავსეა ამოცანებით, მაგრამ არ ჩანს, სად ფერხდება სამუშაო.'
    ],
    process: 'როგორ მიმდინარეობს პროექტი',
    steps: [
      ['პირველი საუბარი', 'მიამბობთ, რაზე მუშაობთ და სად ფერხდება საქმე. ვირჩევთ ერთ პროცესს ან კითხვას, რომლითაც დავიწყებთ.'],
      ['შეფასება', 'თანამშრომლებთან ერთად ვნახულობ, როგორ სრულდება სამუშაო დღეს. ვთანხმდებით, რას გავზომავთ.'],
      ['გამოცდა', 'ცვლილებას ჯერ ერთ გუნდთან, რეალურ სამუშაოზე ვცდით და მხოლოდ შემდეგ ვაფართოებთ.'],
      ['გადაბარება', 'შედეგს საწყის მდგომარეობას ვადარებთ. აღვწერ მუშაობის წესს და ვამზადებ გუნდს, რომელიც პროცესს გააგრძელებს.']
    ],
    questions: 'ხშირი კითხვები',
    where: 'სად მუშაობთ?',
    languages: 'რომელ ენებზე საუბრობთ?',
    roles: 'როგორი თანამშრომლობა გაინტერესებთ?',
    rolesAnswer: 'ძირითადად კონსულტაცია, პროექტების დანერგვა და საერთაშორისო თანამშრომლობა. შესაფერის შემთხვევაში სრულ განაკვეთსაც განვიხილავ.',
    qualifications: 'რა Agile სერტიფიკატები გაქვთ?',
    contact: 'განვიხილოთ თქვენი პროექტი'
  },
  uk: {
    link: 'Agile-коучинг і AI-консалтинг',
    title: 'Agile-коучинг і AI-консалтинг',
    searchTitle: 'Agile-коучинг і AI-консалтинг',
    description: 'Agile-коуч і AI-консультант у Тбілісі. Ананія Девсурашвілі допомагає командам усувати затримки й випробовувати автоматизацію з AI, віддалено за європейським часом.',
    lead: 'Допомагаю компаніям знайти, де застрягає робота, і виправити це завдяки кращим процесам, вдало обраному AI-інструменту або обом.',
    signs: 'Коли варто звернутися',
    deliverables: 'Що я можу зробити',
    evidence: 'Відповідний досвід',
    ai: [
      'Працівники вручну переносять ті самі дані між системами.',
      'Ви вже пробували AI-інструменти, але ніхто не може сказати, що змінилося.',
      'Вам потрібен асистент або агент і чіткі правила перевірки його роботи.'
    ],
    management: [
      'Релізи чекають на рішення, і незрозуміло, хто їх ухвалює.',
      'Команди залежать одна від одної та надто пізно дізнаються про затримки.',
      'У Jira повно завдань, але не видно, де застрягає робота.'
    ],
    process: 'Як проходить проєкт',
    steps: [
      ['Перша розмова', 'Ви розповідаєте, над чим працюєте й де виникають труднощі. Обираємо один процес або питання для початку.'],
      ['Оцінювання', 'Разом із працівниками дивлюся, як робота виконується зараз. Узгоджуємо, що вимірювати.'],
      ['Випробування', 'Перевіряємо зміну на реальній роботі з однією командою, перш ніж поширювати її далі.'],
      ['Передання', 'Порівнюємо результат із початковим станом. Описую процес і навчаю команду, яка працюватиме з ним далі.']
    ],
    questions: 'Поширені запитання',
    where: 'Де ви працюєте?',
    languages: 'Якими мовами ви володієте?',
    roles: 'Яка співпраця вас цікавить?',
    rolesAnswer: 'Переважно консалтинг, упровадження проєктів і міжнародна співпраця. Розглядаю й повну зайнятість, якщо пропозиція мені підходить.',
    qualifications: 'Які у вас сертифікації з Agile?',
    contact: 'Обговорити проєкт'
  }
}
export const consultingPath = 'work/consulting/'
export const consultingText = lang => text[lang]
