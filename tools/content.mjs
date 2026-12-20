// One source of copy for the site, CVs, structured data and plain-text profiles.
// Set SITE_URL when building for a custom domain. Preserve subdirectories on Pages.
const location = new URL(process.env.SITE_URL || 'https://homelander3939.github.io/Portfolio/')
if (location.protocol !== 'https:' || location.search || location.hash || location.username || location.password) {
  throw Error('SITE_URL must be an HTTPS site URL without credentials, query or fragment')
}
export const base = location.href.replace(/\/*$/, '/')
export const email = 'ananiadevsurashvili@gmail.com'
export const linkedIn = 'https://www.linkedin.com/in/anania-devsurashvili/'
export const github = 'https://github.com/Homelander3939'
export const studio = 'https://devsolabs.com/'
export const credentials = [
  ['CSM', 'Certified ScrumMaster', 'Scrum Alliance'],
  ['PSM II', 'Professional Scrum Master II', 'Scrum.org'],
  ['PSM I', 'Professional Scrum Master I', 'Scrum.org'],
  ['PSPO I', 'Professional Scrum Product Owner I', 'Scrum.org'],
  ['PSK I', 'Professional Scrum with Kanban I', 'Scrum.org'],
  ['PAL I', 'Professional Agile Leadership I', 'Scrum.org']
]

export function profile(lang) {
  const t = (en, ka) => lang === 'ka' ? ka : en
  const first = t('Anania', 'ანანია')
  const last = t('Devsurashvili', 'დევსურაშვილი')
  const name = first + ' ' + last
  const role = t('Senior Scrum Master', 'უფროსი Scrum Master')
  const coach = t('Agile Coach', 'Agile ქოუჩი')
  const interest = t('AI & Tech Enthusiast', 'AI-ისა და ტექნოლოგიების ენთუზიასტი')
  const title = t(name + ' | Senior Scrum Master & Agile Coach', name + ' | Scrum Master და Agile ქოუჩი')
  const intro = t(
    'I’ve worked in IT for 8 years, including 6 years leading and coaching software teams.',
    'IT სფეროში 8-წლიანი გამოცდილება მაქვს, აქედან 6 წელი გუნდების მართვასა და ქოუჩინგში.'
  )
  const description = t(
    'Anania Devsurashvili, Senior Scrum Master and Agile Coach in Tbilisi. 8 years in IT, including 6 leading and coaching teams. Open to roles and contracts.',
    'ანანია დევსურაშვილი, Scrum Master და Agile ქოუჩი თბილისში. 8 წელი IT სფეროში, აქედან 6 წელი გუნდების მართვასა და ქოუჩინგში. გამოცდილება, პროექტები და CV.'
  )
  const available = t('Open to full-time & contract work', 'ღია ვარ დასაქმებისა და თანამშრომლობისთვის')
  const city = t('Tbilisi, Georgia', 'თბილისი, საქართველო')
  const languages = t('Georgian (native), English (professional), Russian (basic)', 'ქართული (მშობლიური), ინგლისური (სამუშაო დონე), რუსული (საბაზისო)')
  const summary = intro + ' ' + t(
    'I’ve helped a team of interns deliver two internal platforms. I also build business software and automate publishing workflows.',
    'სტაჟიორების გუნდს ორი შიდა პლატფორმის შექმნაში დავეხმარე. ასევე ვქმნი ბიზნესპროგრამებს და ვმუშაობ საგამომცემლო პროცესების ავტომატიზაციაზე.'
  )
  const jobs = [
    {
      company: 'Caucasus Auto Import', role: role + t(' & ', ' და ') + coach,
      date: t('Jan 2024 – Present', 'იან 2024 – დღემდე'),
      text: t('I work with product and operations teams to introduce Scrum and Kanban. I configure Jira boards and use cycle time and work in progress to spot bottlenecks in retrospectives.',
        'პროდუქტისა და ოპერაციების გუნდებთან ერთად ვნერგავ Scrum-სა და Kanban-ს. ვაწყობ Jira-ს დაფებს. რეტროსპექტივებზე ვაანალიზებთ ამოცანების შესრულების დროსა და მიმდინარე სამუშაოს მოცულობას, რათა ვიპოვოთ შეფერხების მიზეზები.')
    },
    {
      id: 'betsson', company: 'Betsson Group', role: t('Scrum Master & Agile Coach', 'Scrum Master და Agile ქოუჩი'),
      date: t('Mar 2021 – Jan 2024', 'მარ 2021 – იან 2024'),
      text: t('I recruited and coached a team of interns who delivered two internal platforms for support assessment and candidate testing. I also coordinated teams in Georgia and Ireland on Europebet’s AWS infrastructure.',
        'სტაჟიორებისგან ჩამოვაყალიბე გუნდი, რომელმაც მხარდაჭერის თანამშრომელთა შეფასებისა და კანდიდატების ტესტირების ორი შიდა პლატფორმა შექმნა. Europebet-ის AWS ინფრასტრუქტურის პროექტზე საქართველოსა და ირლანდიის გუნდების მუშაობას ვუწევდი კოორდინაციას.')
    },
    {
      id: 'alte', company: t('Alte University', 'ალტე უნივერსიტეტი'), role: t('Professor, Faculty of Information Technology', 'IT ფაკულტეტის პროფესორი'),
      date: t('Sep 2022 – Present', 'სექ 2022 – დღემდე'),
      text: t('I teach IT project management and artificial intelligence. I also designed a five-credit course on blockchain and smart contracts with 44 contact hours.',
        'სტუდენტებს ვასწავლი IT პროექტების მართვასა და ხელოვნურ ინტელექტს. ასევე შევიმუშავე ბლოკჩეინისა და ჭკვიანი კონტრაქტების ხუთკრედიტიანი კურსი, რომელიც 44 საკონტაქტო საათს მოიცავს.')
    },
    {
      company: 'IT STEP Academy Georgia', role: t('IT Project Manager', 'IT პროექტების მენეჯერი'),
      date: t('Jun 2019 – Mar 2021', 'ივნ 2019 – მარ 2021'),
      text: t('I ran IT education programs, international hackathons and innovation summits, coordinating instructors, operations staff and partners.',
        'ვმართავდი IT საგანმანათლებლო პროგრამებს, საერთაშორისო ჰაკათონებსა და ინოვაციების სამიტებს. ვათანხმებდი ლექტორების, საორგანიზაციო გუნდისა და პარტნიორების მუშაობას.')
    },
    {
      company: 'Soy Erasmus Valencia', role: t('IT Project Manager & SEO Lead', 'IT პროექტებისა და SEO-ს ხელმძღვანელი'),
      date: t('Jan 2020 – Jun 2022', 'იან 2020 – ივნ 2022'),
      text: t('On a remote contract, I coordinated website releases and technical SEO work with developers and designers in Trello.',
        'დისტანციურ პროექტზე დეველოპერებსა და დიზაინერებთან ერთად Trello-ში ვგეგმავდი ვებსაიტის განახლებებსა და ტექნიკური SEO-ს გაუმჯობესებას.')
    },
    {
      company: t('Parliament of Georgia', 'საქართველოს პარლამენტი'), role: t('Researcher', 'მკვლევარი'),
      date: '2018 – 2024',
      text: t('I worked on policy research, international youth projects and digital communications for the Sports and Youth Affairs Committee.',
        'სპორტისა და ახალგაზრდულ საქმეთა კომიტეტში ვმუშაობდი კვლევებზე, საერთაშორისო ახალგაზრდულ პროექტებსა და ციფრულ კომუნიკაციაზე.')
    }
  ]
  const education = [
    [t('M.A. in Public Management', 'საჯარო მმართველობის მაგისტრი'), t('German University of Administrative Sciences Speyer', 'შპაიერის ადმინისტრაციულ მეცნიერებათა გერმანული უნივერსიტეტი'), '2018 – 2021'],
    [t('B.A. in Social and Political Science', 'სოციალურ და პოლიტიკურ მეცნიერებათა ბაკალავრი'), t('Ivane Javakhishvili Tbilisi State University', 'ივანე ჯავახიშვილის სახელობის თბილისის სახელმწიფო უნივერსიტეტი'), '2014 – 2018']
  ]
  const teaching = t('I’ve been a professor in Alte University’s Faculty of Information Technology for more than three years. I teach IT project management and artificial intelligence. I use both in my own work, from helping software teams plan releases to building AI tools for newsrooms.',
    'სამ წელზე მეტია, ალტე უნივერსიტეტის IT ფაკულტეტის პროფესორი ვარ. სტუდენტებს ვასწავლი IT პროექტების მართვასა და ხელოვნურ ინტელექტს. ორივე მიმართულებით თავადაც ვმუშაობ. დეველოპერების გუნდებს ახალი ვერსიების გამოშვების დაგეგმვაში ვეხმარები და რედაქციებისთვის AI ინსტრუმენტებს ვქმნი.')
  const categories = {
    all: t('All projects', 'ყველა'),
    product: t('Business tools', 'ბიზნესი'),
    ai: t('AI & media', 'AI და მედია'),
    games: t('Games', 'თამაშები')
  }
  const founder = t('Founder & lead developer', 'დამფუძნებელი და წამყვანი დეველოპერი')
  const publisher = t('Founder & AI product manager', 'დამფუძნებელი და AI პროდუქტის მენეჯერი')
  const projects = [
    {
      slug: 'technewslist', name: 'TechNewsList', category: 'ai', url: 'https://technewslist.com/en',
      caption: t('One story, five languages. I built in checks so I can see which translation still needs an editor.',
        'ერთი სტატია ხუთ ენაზე ქვეყნდება. თითოეულ თარგმანს ცალკე ვამოწმებ და ვხედავ, რომელი საჭიროებს რედაქტირებას.'),
      role: publisher, field: t('AI publishing', 'AI და მედია'), tech: 'React, TypeScript, Supabase, AI agents',
      title: t('Publishing technology news in five languages', 'ტექნოლოგიური სიახლეები ხუთ ენაზე'),
      blurb: t('An AI-assisted newsroom with editorial checks across five languages.', 'AI-ზე დაფუძნებული რედაქცია და მასალების გადამოწმება ხუთ ენაზე.'),
      problem: t('One story can have a finished English article, an incomplete translation and a social post still waiting to go out. A single “published” status hides that distinction.',
        'ერთი სტატიის ინგლისური ვერსია შეიძლება უკვე მზად იყოს, თარგმანი კი ჯერ დაუმთავრებელი. სოციალური ქსელის პოსტიც შეიძლება თავის რიგს ელოდებოდეს. ერთი სტატუსით ამ ყველაფერს ვერ დაინახავ.'),
      action: t('I defined separate checks for research, drafting, translation and distribution. I set rules for when an AI agent should pause for review and when it can continue to the next step.',
        'კვლევის, ტექსტის მომზადების, თარგმნისა და გავრცელების ეტაპებისთვის ცალ-ცალკე განვსაზღვრე შემოწმების წესები. გავწერე, როდის უნდა დაელოდოს AI აგენტი ადამიანის შეფასებას და როდის შეუძლია მუშაობის გაგრძელება.'),
      outcome: t('TechNewsList publishes in five languages. I can check which edition or translation needs attention and review reader traffic separately from automated visits.',
        'TechNewsList ხუთ ენაზე ქვეყნდება. ვხედავ, რომელ გამოშვებას ან თარგმანს სჭირდება გადამოწმება. მკითხველების ვიზიტებს ბოტების აქტივობისგან ცალკე ვაანალიზებ.'),
      alt: t('TechNewsList technology news homepage', 'TechNewsList-ის ტექნოლოგიური სიახლეების გვერდი')
    },
    {
      slug: 'smartbookly', name: 'SmartBookly', category: 'product', url: 'https://smartbookly.com/',
      caption: t('I connected the booking calendar to client records so the team can see who needs a follow-up and assign it.',
        'ჯავშნების კალენდარი კლიენტების ბაზას დავუკავშირე. გუნდი ხედავს, ვისთანაა საჭირო დაკავშირება და ვინ აიღებს ამ საქმეს.'),
      role: founder, field: t('Business software', 'ბიზნესპროგრამა'), tech: 'React, TypeScript, Supabase, PostgreSQL, OpenAI',
      title: t('From booking to follow-up in one workspace', 'ჯავშნიდან კლიენტთან დაკავშირებამდე ერთ სივრცეში'),
      blurb: t('A booking calendar, CRM and AI assistant for small teams.', 'ჯავშნების კალენდარი, CRM და AI ასისტენტი მცირე გუნდებისთვის.'),
      problem: t('A booking creates more work than a calendar entry. Someone has to find the client record, assign the next task and check whether it happened.',
        'ჯავშნის კალენდარში დამატების შემდეგ თანამშრომელმა კლიენტის მონაცემები უნდა მოძებნოს, შემდეგი დავალება გადაანაწილოს და მის შესრულებას ადევნოს თვალი.'),
      action: t('I built SmartBookly around the appointment. I connected bookings, customer records, tasks and team chat, then added an assistant that can find a record or create a task from a request.',
        'SmartBookly-ში ჯავშანს დავუკავშირე კლიენტის მონაცემები, დავალებები და გუნდის ჩატი. შემდეგ დავამატე ასისტენტი, რომელიც მოთხოვნის მიხედვით პოულობს ჩანაწერს ან ქმნის დავალებას.'),
      outcome: t('A team can take an online booking, schedule a follow-up and review activity in the same workspace. The assistant is available in chat, by phone and through Telegram.',
        'გუნდს ერთ სივრცეში შეუძლია ონლაინ ჯავშნის მიღება, მომდევნო ვიზიტის დაგეგმვა და აქტივობის ნახვა. ასისტენტთან დაკავშირება შესაძლებელია ჩატით, ტელეფონით და Telegram-ით.'),
      alt: t('SmartBookly monthly calendar with sample bookings', 'SmartBookly-ის კალენდარი ჯავშნების მაგალითებით')
    },
    {
      slug: 'devsolabs', name: 'Devso Labs', category: 'product', url: studio,
      caption: t('What would the first version cost? Change a feature or a deadline and see how the estimate shifts.',
        'რა დაჯდება პირველი ვერსია? შეცვალეთ ფუნქციები ან ვადა და ნახეთ, როგორ იცვლება სავარაუდო ღირებულება.'),
      role: t('Creator & product designer', 'ავტორი და პროდუქტის დიზაინერი'),
      field: t('Project planning', 'პროექტის დაგეგმვა'),
      tech: t('Interactive cost calculator, AI advisor, multilingual interface', 'ხარჯების კალკულატორი, AI მრჩეველი, მრავალენოვანი ინტერფეისი'),
      title: t('Turning a product idea into a first estimate', 'იდეიდან პროექტის ღირებულების შეფასებამდე'),
      blurb: t('A project estimator and AI advisor for planning software builds.', 'პროექტის ხარჯების კალკულატორი და AI მრჩეველი.'),
      problem: t('A founder may know what their customers need without knowing what to ask a development team for. A single price gives them little help deciding which features can wait.',
        'დამფუძნებელმა ხშირად იცის, რა სჭირდება მომხმარებელს, მაგრამ უჭირს ტექნიკური მოთხოვნების ჩამოყალიბება. მხოლოდ საბოლოო ფასით ვერ გადაწყვეტს, რომელი ფუნქცია შეიძლება მოგვიანებით დაემატოს.'),
      action: t('I created Devso Labs so visitors can start with a business problem, choose a type of product and try different combinations of features. I included an AI advisor for people who need help defining the first version.',
        'Devso Labs-ში მომხმარებელს შეუძლია აღწეროს ამოცანა, აირჩიოს პროდუქტის ტიპი და სცადოს ფუნქციების სხვადასხვა კომბინაცია. დავამატე AI მრჩეველი, რომელიც პირველი ვერსიის დაგეგმვაში ეხმარება.'),
      outcome: t('Visitors can see how features and timing change the estimate. They can bring that shortlist to the first conversation and discuss the trade-offs with a developer.',
        'მომხმარებელი ხედავს, როგორ იცვლება სავარაუდო ფასი ფუნქციებისა და ვადების მიხედვით. პირველივე შეხვედრაზე შეუძლია დეველოპერთან კონკრეტული ვარიანტები განიხილოს.'),
      alt: t('Devso Labs project planning website', 'Devso Labs-ის პროექტის დაგეგმვის გვერდი')
    },
    {
      slug: 'hrhubly', name: 'HRHubly', category: 'product', url: 'https://www.hrhubly.com/',
      caption: t('I put test results next to each application so recruiters can compare candidates without a separate spreadsheet.',
        'ტესტის შედეგები პირდაპირ განაცხადს დავუკავშირე, რომ რეკრუტერებს კანდიდატების შესადარებლად ცალკე ცხრილი აღარ დასჭირდეთ.'),
      role: founder, field: t('Recruitment software', 'რეკრუტინგი'), tech: 'React, TypeScript, Supabase',
      title: t('Keeping candidate assessments with the application', 'კანდიდატის განაცხადი და შეფასება ერთ სივრცეში'),
      blurb: t('Custom hiring tests, automated scoring and candidate tracking.', 'კანდიდატების შერჩევა, ტესტების შექმნა და ავტომატური შეფასება.'),
      problem: t('Recruiters need to know which candidates have taken a test, how they scored and who needs a follow-up. Separate forms and spreadsheets make that difficult to see.',
        'რეკრუტერს უნდა შეეძლოს სწრაფად გაარკვიოს, ვინ გაიარა ტესტი, რა ქულა მიიღო და ვისთან არის საჭირო დაკავშირება. ცალკეულ ფორმებსა და ცხრილებში ამის მოძიება რთულია.'),
      action: t('I built a test editor for timed assessments with text, images and multiple-choice questions. I connected test assignments and results to the candidate pipeline.',
        'შევქმენი დროში შეზღუდული ტესტების რედაქტორი ტექსტური, სურათიანი და არჩევითპასუხიანი კითხვებისთვის. ტესტების გაგზავნა და შედეგები კანდიდატის პროფილს დავუკავშირე.'),
      outcome: t('Recruiters can assign assessments in bulk, compare scores and export reports for hiring managers. The hiring team makes the final decision.',
        'რეკრუტერებს შეუძლიათ ტესტების ერთდროულად გაგზავნა, ქულების შედარება და ანგარიშების ექსპორტი. საბოლოო გადაწყვეტილებას შერჩევის გუნდი იღებს.'),
      alt: t('HRHubly recruitment platform homepage', 'HRHubly-ის მთავარი გვერდი')
    },
    {
      slug: 'sportsbriefly', name: 'SportsBriefly', category: 'ai', url: 'https://sportsbriefly.com/en',
      caption: t('The score is in, but the video is still rendering. I made it possible to publish the match report first.',
        'ანგარიში უკვე ცნობილია, ვიდეო კი ჯერ მზადდება. გამოქვეყნების პროცესი ისე ავაწყვე, რომ მატჩის მიმოხილვას ვიდეოს ლოდინი არ დასჭირდეს.'),
      role: publisher, field: t('Sports media', 'სპორტული მედია'), tech: t('AI agents, publishing APIs, video automation', 'AI აგენტები, გამოქვეყნების API-ები, ვიდეოს ავტომატიზაცია'),
      title: t('A sports briefing for a three-minute break', 'სპორტული ამბები სამ წუთში'),
      blurb: t('Daily sports coverage across articles, social posts and video.', 'ყოველდღიური სპორტული ამბები სტატიების, პოსტებისა და ვიდეოების სახით.'),
      problem: t('A match result has a short shelf life. A delayed video or social post can hold up an otherwise complete edition if every format shares the same deadline and status.',
        'მატჩის შედეგი სწრაფად ძველდება. თუ ყველა ფორმატს საერთო ვადა და სტატუსი აქვს, დაგვიანებულმა ვიდეომ ან პოსტმა შეიძლება მთელი გამოშვება შეაფერხოს.'),
      action: t('I designed the daily workflow around separate article, social and video steps. Each has its own checks, so I can tell what was drafted, what was sent and what actually went live.',
        'სტატიების, სოციალური პოსტებისა და ვიდეოების მომზადება ერთმანეთისგან გავმიჯნე. თითოეულ ეტაპზე ცალკე ვამოწმებ, რა მომზადდა, რა გაიგზავნა და რა გამოქვეყნდა.'),
      outcome: t('Readers can scan scores, fixtures and the day’s main stories in a short briefing. I can investigate an incomplete video or post without resending the whole edition.',
        'მკითხველი მოკლე მიმოხილვაში ნახულობს ანგარიშებს, განრიგსა და დღის მთავარ ამბებს. შემიძლია ცალკე შევამოწმო შეფერხებული ვიდეო ან პოსტი მთელი გამოშვების ხელახლა გაგზავნის გარეშე.'),
      alt: t('SportsBriefly scoreboard and fixtures', 'SportsBriefly-ის შედეგები და მატჩების განრიგი')
    },
    {
      slug: 'front-line', name: 'Front Line', category: 'games', url: 'https://liberation-campaign.lovable.app/',
      caption: t('Plan a campaign on a real map, close the browser and come back to the decisions you made.',
        'დაგეგმეთ კამპანია რეალურ რუკაზე. ბრაუზერის დახურვის შემდეგაც შეგიძლიათ თამაში იქიდან გააგრძელოთ, სადაც შეჩერდით.'),
      role: t('Game design & development', 'თამაშის დიზაინი და პროგრამირება'),
      field: t('Browser strategy game', 'სტრატეგიული თამაში'),
      tech: 'React, TypeScript, Canvas, WebGL, Zustand, Supabase',
      title: t('A strategy campaign that runs in the browser', 'სტრატეგიული თამაში პირდაპირ ბრაუზერში'),
      blurb: t('A map-based strategy game with persistent progress and adaptive graphics.', 'სტრატეგიული თამაში პროგრესის შენახვითა და ადაპტიური გრაფიკით.'),
      problem: t('A strategy campaign asks players to track a map, manage resources and make decisions over many sessions. The challenge was to fit all of that into a browser on different devices.',
        'სტრატეგიულ თამაშში მოთამაშე რუკას აკვირდება, რესურსებს მართავს და თამაშს რამდენიმე სესიად აგრძელებს. ამოცანა იყო, ეს ყველაფერი სხვადასხვა მოწყობილობის ბრაუზერში მოგვექცია.'),
      action: t('I worked on the link between the map, headquarters, treasury and commander progression. The game adjusts visual effects to the device and saves each commander’s progress.',
        'ვიმუშავე რუკის, შტაბის, ბიუჯეტისა და მეთაურის განვითარების სისტემების ერთმანეთთან დაკავშირებაზე. თამაში გრაფიკულ ეფექტებს მოწყობილობის შესაძლებლობებს არგებს და თითოეული მეთაურის პროგრესს ინახავს.'),
      outcome: t('Players can open a link, start a fictional campaign on a real map and return to their saved decisions in another session. The leaderboard gives them a way to compare progress.',
        'მოთამაშეს შეუძლია ბმულიდან გახსნას თამაში, რეალურ რუკაზე დაიწყოს გამოგონილი კამპანია და მოგვიანებით შენახული ადგილიდან გააგრძელოს. შედეგების შედარება რეიტინგის ცხრილშიც შეუძლია.'),
      alt: t('Front Line browser strategy game', 'Front Line-ის სტრატეგიული თამაში ბრაუზერში')
    }
  ]
  return { lang, t, name, first, last, role, coach, interest, title, description, intro, available, city, languages,
    jobs, education, teaching, categories, projects, summary }
}
