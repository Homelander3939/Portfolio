// Text for the home page section and consulting/. It lives outside site-copy.json because the admin API validates that
// file against the shape it started with, so a new field there needs a server update.
// Services, projects, jobs and certificates come from the shared profile.
const text = {
  en: {
    menu: 'Consulting',
    see: 'See services in detail',
    seeOne: 'See this service',
    onPage: 'On this page',
    short: {management: 'Agile and management', ai: 'AI and automation'},
    facts: [
      ['8+', 'years in IT'],
      ['6+', 'years leading and coaching software teams'],
      ['6', 'Scrum certifications, including PSM II'],
      ['Europe', 'remote or on-site']
    ],
    overview: {
      management: 'When delivery is slow, work is usually waiting for a decision, an approval or another team. I trace how requests come in, who sets priorities and where they stop. Then I coach the teams and their managers through the change.',
      ai: 'I look for one task that is repetitive, easy to check and worth the effort, and build a small working version of the solution. Your team tries it on real work before you decide whether to extend it.'
    },
    receives: 'What you get',
    results: {
      management: [
        'A written assessment of where work waits and why.',
        'A list of who decides what, agreed with your managers.',
        'Jira boards and dashboards your teams can maintain themselves.',
        'A phased change plan with the measures we agreed on.'
      ],
      ai: [
        'A list of AI use cases ranked by value, effort and risk.',
        'A working prototype, tried by your own team.',
        'Written rules for what AI may do alone and what a person must approve.',
        'A before-and-after comparison, documentation and training.'
      ]
    },
    formats: 'Ways to work together',
    formatsIntro: 'You can start with one of these and decide on the next step when you see the result.',
    options: [
      ['Assessment', 'You know something is slow, but you don’t know why.', 'I talk to the people involved, review your boards and tools, and write up what I found with recommended next steps.'],
      ['Pilot', 'You have one process or idea you want to test.', 'We change one workflow or build one AI prototype with one team, then compare it with the starting point.'],
      ['Implementation and coaching', 'You know what to change and need help making it work.', 'I work alongside your teams to introduce the change, coach the people who will lead it and hand it over.']
    ],
    faq: [
      ['How do I know if I need Agile coaching or AI?', 'You don’t have to know in advance. Tell me what is slow or frustrating. The assessment shows whether a process change, a tool or both would help.'],
      ['How much does it cost?', 'It depends on the scope. We agree on the scope, timing and price in writing before any work starts.'],
      ['Can you work with the tools we already use?', 'Yes, I start with what you have. I configure Jira, and I also work with Confluence, Miro and Trello. For AI projects, I check first how your current systems can be connected.'],
      ['What should I prepare for the first conversation?', 'One example of work that took too long, and an idea of who does that work today. That is enough to start.']
    ],
    link: 'Agile coaching and AI consulting',
    title: 'Agile coaching and AI consulting',
    searchTitle: 'Agile Coaching & AI Consulting',
    description: 'Agile coaching, PMO and Jira improvement, and AI automation pilots with Anania Devsurashvili. Based in Tbilisi, Georgia, working remotely or on-site in Europe.',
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
    menu: 'კონსულტაცია',
    see: 'სერვისები დეტალურად',
    seeOne: 'სერვისის ნახვა',
    onPage: 'ამ გვერდზე',
    short: {management: 'Agile და მართვა', ai: 'AI და ავტომატიზაცია'},
    facts: [
      ['8+', 'წელი IT სფეროში'],
      ['6+', 'წელი გუნდების მართვასა და ქოუჩინგში'],
      ['6', 'Scrum სერტიფიკატი, მათ შორის PSM II'],
      ['ევროპა', 'დისტანციურად ან ადგილზე']
    ],
    overview: {
      management: 'როცა საქმე ნელა მიდის, ის ხშირად გადაწყვეტილებას, თანხმობას ან სხვა გუნდს ელოდება. ვარკვევ, როგორ შემოდის მოთხოვნები, ვინ განსაზღვრავს პრიორიტეტებს და სად ჩერდება სამუშაო. შემდეგ გუნდებსა და მათ ხელმძღვანელებს ცვლილების დანერგვაში ვეხმარები.',
      ai: 'ვეძებ ერთ განმეორებად ამოცანას, რომლის შემოწმებაც მარტივია და გაუმჯობესებაც ღირს, და ვქმნი გადაწყვეტის მცირე სამუშაო ვერსიას. თქვენი გუნდი მას რეალურ სამუშაოზე ცდის და მხოლოდ ამის შემდეგ წყვეტთ, გააფართოოთ თუ არა.'
    },
    receives: 'რას მიიღებთ',
    results: {
      management: [
        'წერილობით შეფასებას: სად ჩერდება სამუშაო და რატომ.',
        'ხელმძღვანელებთან შეთანხმებულ სიას: ვინ რა გადაწყვეტილებას იღებს.',
        'Jira-ს დაფებს, რომელთა მართვასაც გუნდები დამოუკიდებლად შეძლებენ.',
        'ცვლილებების ეტაპობრივ გეგმას და შეთანხმებულ საზომებს.'
      ],
      ai: [
        'AI-ის გამოყენების შესაძლებლობების სიას, დალაგებულს სარგებლის, ძალისხმევისა და რისკის მიხედვით.',
        'სამუშაო პროტოტიპს, რომელიც თქვენმა გუნდმა გამოსცადა.',
        'წერილობით წესებს: რას აკეთებს AI დამოუკიდებლად და რას სჭირდება ადამიანის თანხმობა.',
        'საწყისი მდგომარეობისა და შედეგის შედარებას, დოკუმენტაციასა და ტრენინგს.'
      ]
    },
    formats: 'თანამშრომლობის ფორმატები',
    formatsIntro: 'შეგიძლიათ ერთ-ერთი ფორმატით დაიწყოთ და შემდეგი ნაბიჯი შედეგის ნახვის შემდეგ აირჩიოთ.',
    options: [
      ['შეფასება', 'იცით, რომ რაღაც ფერხდება, მაგრამ მიზეზი არ იცით.', 'ვესაუბრები პროცესის მონაწილეებს, ვამოწმებ დაფებსა და ინსტრუმენტებს და წერილობით გიზიარებთ დასკვნებსა და რეკომენდაციებს.'],
      ['პილოტი', 'გაქვთ ერთი პროცესი ან იდეა, რომლის გამოცდაც გსურთ.', 'ერთ გუნდთან ერთად ვცვლით ერთ პროცესს ან ვქმნით ერთ AI პროტოტიპს და შედეგს საწყის მდგომარეობას ვადარებთ.'],
      ['დანერგვა და ქოუჩინგი', 'იცით, რა უნდა შეიცვალოს, და დანერგვაში დახმარება გჭირდებათ.', 'თქვენს გუნდებთან ერთად ვნერგავ ცვლილებას, ვამზადებ ადამიანებს, რომლებიც მას უხელმძღვანელებენ, და პროცესს მათ ვაბარებ.']
    ],
    faq: [
      ['როგორ გავიგო, Agile ქოუჩინგი მჭირდება თუ AI?', 'წინასწარ ამის ცოდნა საჭირო არ არის. მითხარით, რა ფერხდება. შეფასება აჩვენებს, რა დაგეხმარებათ: პროცესის შეცვლა, ახალი ინსტრუმენტი თუ ორივე.'],
      ['რა ღირს მომსახურება?', 'ფასი სამუშაოს მოცულობაზეა დამოკიდებული. სამუშაოს დაწყებამდე წერილობით ვთანხმდებით მოცულობაზე, ვადებსა და ფასზე.'],
      ['შეგიძლიათ ჩვენს არსებულ ინსტრუმენტებთან მუშაობა?', 'დიახ, არსებული ინსტრუმენტებით ვიწყებ. ვაწყობ Jira-ს და ვმუშაობ Confluence-ით, Miro-თი და Trello-თი. AI პროექტებში ჯერ ვამოწმებ, როგორ შეიძლება თქვენი სისტემების დაკავშირება.'],
      ['რა მოვამზადო პირველი საუბრისთვის?', 'ერთი მაგალითი საქმისა, რომელსაც ზედმეტად დიდი დრო დასჭირდა, და ინფორმაცია, ვინ ასრულებს მას დღეს. დასაწყებად ესეც საკმარისია.']
    ],
    link: 'Agile ქოუჩინგი და AI კონსულტაცია',
    title: 'Agile ქოუჩინგი და AI კონსულტაცია',
    searchTitle: 'Agile ქოუჩინგი და AI კონსულტაცია',
    description: 'Agile ქოუჩინგი, PMO-სა და Jira-ს პროცესების გაუმჯობესება და AI ავტომატიზაციის პილოტები ანანია დევსურაშვილთან. თბილისიდან დისტანციურად ან ადგილზე, ევროპაში.',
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
    menu: 'Консалтинг',
    see: 'Докладно про послуги',
    seeOne: 'Про цю послугу',
    onPage: 'На цій сторінці',
    short: {management: 'Agile та управління', ai: 'AI й автоматизація'},
    facts: [
      ['8+', 'років в ІТ'],
      ['6+', 'років керівництва й коучингу команд розробки'],
      ['6', 'сертифікацій зі Scrum, зокрема PSM II'],
      ['Європа', 'віддалено або на місці']
    ],
    overview: {
      management: 'Коли робота просувається повільно, вона зазвичай чекає на рішення, погодження або іншу команду. Я з’ясовую, як надходять запити, хто визначає пріоритети й де робота зупиняється. Потім допомагаю командам і керівникам упровадити зміни.',
      ai: 'Шукаю одне повторюване завдання, результат якого легко перевірити і яке варто покращити, та створюю невелику робочу версію рішення. Ваша команда випробовує її на реальній роботі, і лише потім ви вирішуєте, чи поширювати її далі.'
    },
    receives: 'Що ви отримаєте',
    results: {
      management: [
        'Письмову оцінку того, де й чому зупиняється робота.',
        'Погоджений із керівниками перелік: хто які рішення ухвалює.',
        'Дошки й дашборди Jira, які команди зможуть підтримувати самостійно.',
        'Поетапний план змін з узгодженими показниками.'
      ],
      ai: [
        'Перелік сценаріїв застосування AI, упорядкований за користю, витратами й ризиком.',
        'Робочий прототип, який випробувала ваша команда.',
        'Письмові правила: що AI робить самостійно, а що має погодити людина.',
        'Порівняння результату з початковим станом, документацію та навчання.'
      ]
    },
    formats: 'Формати співпраці',
    formatsIntro: 'Можна почати з одного формату й обрати наступний крок, коли побачите результат.',
    options: [
      ['Оцінювання', 'Ви бачите, що робота сповільнюється, але не знаєте чому.', 'Розмовляю з учасниками процесу, переглядаю дошки й інструменти та письмово описую висновки й рекомендовані кроки.'],
      ['Пілот', 'Ви маєте один процес або ідею, які хочете перевірити.', 'З однією командою змінюємо один процес або створюємо один AI-прототип і порівнюємо результат із початковим станом.'],
      ['Упровадження й коучинг', 'Ви знаєте, що змінити, і потребуєте допомоги з упровадженням.', 'Працюю разом із вашими командами над упровадженням змін, навчаю тих, хто ними керуватиме, і передаю їм процес.']
    ],
    faq: [
      ['Як зрозуміти, що мені потрібно: Agile-коучинг чи AI?', 'Знати це заздалегідь не обов’язково. Розкажіть, що працює повільно або заважає. Оцінювання покаже, що допоможе: зміна процесу, новий інструмент чи обидва варіанти.'],
      ['Скільки це коштує?', 'Вартість залежить від обсягу роботи. До початку ми письмово погоджуємо обсяг, терміни й ціну.'],
      ['Чи можете ви працювати з нашими інструментами?', 'Так, я починаю з того, що у вас уже є. Налаштовую Jira, а також працюю з Confluence, Miro і Trello. У проєктах з AI спершу перевіряю, як можна під’єднати ваші системи.'],
      ['Що підготувати до першої розмови?', 'Один приклад роботи, яка тривала надто довго, і розуміння, хто виконує її зараз. Цього достатньо для початку.']
    ],
    link: 'Agile-коучинг і AI-консалтинг',
    title: 'Agile-коучинг і AI-консалтинг',
    searchTitle: 'Agile-коучинг і AI-консалтинг',
    description: 'Agile-коучинг, покращення PMO і Jira та пілоти з AI-автоматизації від Ананії Девсурашвілі. Віддалено з Тбілісі або на місці в Європі.',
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
export const consultingPath = 'consulting/'
// The page's first address. It keeps a redirect for links that were already shared or indexed.
export const oldConsultingPath = 'work/consulting/'
export const consultingText = lang => text[lang]
