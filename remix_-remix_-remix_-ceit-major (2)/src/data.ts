import { Member, Trip, Project } from './types';

export const INITIAL_MEMBERS: Member[] = [
  // --- SSA REPRESENTATIVES ---
  {
    id: 'y2-ec-1',
    name: 'May Thiri Kyaw',
    role: 'Executive Committee (EC)',
    year: '2nd Year',
    email: 'maythirikyaw.ceit@univ.edu',
    bio: 'Experienced second-year leader designing responsive dashboards, handling client-side routing, and organizing major code labs.',
    skills: [],
    avatarColor: 'bg-pink-600 text-white',
    imageUrl: '',
    category: 'representative'
  },

  // --- SECOND YEAR (EC) ---
  {
    id: 'y2-ec-2',
    name: 'Aung Kaung Myat',
    role: 'Executive Committee (EC)',
    year: '2nd Year',
    email: 'aungkaungmyat.ceit@univ.edu',
    bio: 'Dedicated backend developer designing robust API frameworks, implementing SQL security policies, and managing server processes.',
    skills: [],
    avatarColor: 'bg-blue-600 text-white',
    imageUrl: '',
    category: 'EC'
  },

  // --- FIRST YEAR ---
  {
    id: 'y1-m-1',
    name: 'Swan Htet Aung',
    role: 'Member',
    year: '1st Year',
    email: 'swanhtetaung.ceit@univ.edu',
    bio: 'Enthusiastic first-year learner focused on logical thinking, basic algorithms, and setting up efficient version control routines.',
    skills: [],
    avatarColor: 'bg-slate-600 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-ec-1',
    name: 'Kaung Sett Zaw',
    role: 'Executive Committee (EC)',
    year: '1st Year',
    email: 'kaungsettzaw.ceit@univ.edu',
    bio: '',
    skills: [],
    avatarColor: 'bg-indigo-500 text-white',
    imageUrl: '',
    category: 'EC'
  },
  {
    id: 'y1-m-2',
    name: 'Thet Hmue Wai Zin',
    role: 'Member',
    year: '1st Year',
    email: 'thethmue@univ.edu',
    bio: 'Fascinated by user interactions and client-side styling. Committed to exploring Tailwind CSS and standard JavaScript patterns.',
    skills: [],
    avatarColor: 'bg-amber-500 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-3',
    name: 'Kay Khine',
    role: 'Member',
    year: '1st Year',
    email: 'kaykhine.ceit@univ.edu',
    bio: 'Excited about algorithmic problem solving, clean structures in object-oriented programming, and functional software patterns.',
    skills: [],
    avatarColor: 'bg-teal-600 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-4',
    name: 'Chan Myae Khaing',
    role: 'Member',
    year: '1st Year',
    email: 'chanmyae@univ.edu',
    bio: 'Focused on core data structures, relational database schemas, and writing maintainable code modules.',
    skills: [],
    avatarColor: 'bg-cyan-600 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-5',
    name: 'Hteik Htar Aung',
    role: 'Member',
    year: '1st Year',
    email: 'hteikhtar.ceit@univ.edu',
    bio: 'Bridges the gap between tech requirements and design documents. Enjoys exploring clean layouts and writing informative guides.',
    skills: [],
    avatarColor: 'bg-rose-500 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-6',
    name: 'Aung Phyo Kyaw',
    role: 'Member',
    year: '1st Year',
    email: 'aungphyokyaw@univ.edu',
    bio: 'Intrigued by network architectures, secure system administration, and automation script crafting with Python.',
    skills: [],
    avatarColor: 'bg-blue-500 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-7',
    name: 'Hnin Lae Yee',
    role: 'Member',
    year: '1st Year',
    email: 'hninlaeyee@univ.edu',
    bio: 'Visual thinker who crafts high-fidelity wireframes in Figma and translates them into semantic web layouts.',
    skills: [],
    avatarColor: 'bg-pink-500 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-8',
    name: 'Aung Bhone Oo',
    role: 'Member',
    year: '1st Year',
    email: 'aungbhoneoo@univ.edu',
    bio: 'Driven to master backend databases, query optimization, and architectural principles of enterprise applications.',
    skills: [],
    avatarColor: 'bg-violet-600 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-9',
    name: 'Ngwe Thazin Moh Moh Lwin',
    role: 'Member',
    year: '1st Year',
    email: 'ngwethazin@univ.edu',
    bio: 'Eager developer exploring CSS grid alignments, responsive viewports, and modern component frameworks.',
    skills: [],
    avatarColor: 'bg-emerald-500 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-10',
    name: 'Paing Min Htet',
    role: 'Member',
    year: '1st Year',
    email: 'paingminhtet@univ.edu',
    bio: 'Hardware enthusiast focusing on microcontrollers, sensor integration, and real-time physical computing systems.',
    skills: [],
    avatarColor: 'bg-orange-600 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-ec-2',
    name: 'May Zun Ko',
    role: 'Executive Committee (EC)',
    year: '1st Year',
    email: 'mayzunko.ceit@univ.edu',
    bio: 'Coordinates team tasks, schedules sprints, and facilitates community collaboration with high energy and organized plans.',
    skills: [],
    avatarColor: 'bg-fuchsia-600 text-white',
    imageUrl: '',
    category: 'EC'
  },
  {
    id: 'y1-m-11',
    name: 'Ei Phyoe Wai',
    role: 'Member',
    year: '1st Year',
    email: 'eiphyoewai@univ.edu',
    bio: 'Passionate about user-centric designs, modular CSS practices, and building components with high accessibility standards.',
    skills: [],
    avatarColor: 'bg-rose-600 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-12',
    name: 'Khon Su Thansin',
    role: 'Member',
    year: '1st Year',
    email: 'khonsuthansin@univ.edu',
    bio: 'Explores business intelligence architectures, complex data transformation, and functional database schemas.',
    skills: [],
    avatarColor: 'bg-sky-500 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-13',
    name: 'Hnin Htet Khaing',
    role: 'Member',
    year: '1st Year',
    email: 'hninhtetkhaing@univ.edu',
    bio: 'Blends creative visuals with technical assets, delivering polished UI elements and rich digital designs.',
    skills: [],
    avatarColor: 'bg-purple-500 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-14',
    name: 'Khant Thaw Zin',
    role: 'Member',
    year: '1st Year',
    email: 'khantthawzin@univ.edu',
    bio: 'Eager competitive programmer solving graph problems, dynamic programming, and optimizing execution limits.',
    skills: [],
    avatarColor: 'bg-red-500 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-15',
    name: 'Aung kaung Satt',
    role: 'Member',
    year: '1st Year',
    email: 'aungkaungsett@univ.edu',
    bio: 'Aspiring full-stack engineer studying server routers, middleware, and secure client-server handshake protocols.',
    skills: [],
    avatarColor: 'bg-lime-600 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-16',
    name: 'Shwe Wah Yaung',
    role: 'Member',
    year: '1st Year',
    email: 'shwewahyaung@univ.edu',
    bio: 'Passionate about mobile user experiences, cross-platform mobile app engines, and stateful widgets.',
    skills: [],
    avatarColor: 'bg-yellow-600 text-slate-900',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-17',
    name: 'Kaung Khant Kyaw',
    role: 'Member',
    year: '1st Year',
    email: 'kaungkhantkyaw@univ.edu',
    bio: 'Unshakable developer with deep persistence, focused on debugging complex code loops and securing critical systems.',
    skills: [],
    avatarColor: 'bg-neutral-800 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-18',
    name: 'Phyo Min Soe',
    role: 'Member',
    year: '1st Year',
    email: 'phyominsoe@univ.edu',
    bio: 'Enjoys developing interactive game mechanics, logic flows, physics simulations, and graphics optimizations.',
    skills: [],
    avatarColor: 'bg-amber-600 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-19',
    name: 'Shyne Wynn Aung',
    role: 'Member',
    year: '1st Year',
    email: 'shynewynnaung@univ.edu',
    bio: 'Fascinated by cloud architecture, container deployments, Linux system tuning, and automated pipelines.',
    skills: [],
    avatarColor: 'bg-indigo-700 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-20',
    name: 'Kaung Zaw Zaw',
    role: 'Member',
    year: '1st Year',
    email: 'kaungzawzaw@univ.edu',
    bio: 'Enthusiastic first-year member focused on exploring web systems, practicing clean layout designs, and supporting community projects.',
    skills: [],
    avatarColor: 'bg-emerald-600 text-white',
    imageUrl: '',
    category: 'member'
  },
  {
    id: 'y1-m-21',
    name: 'Nan Hsu Hlaing',
    role: 'Member',
    year: '1st Year',
    email: 'nanhsuhlaing@univ.edu',
    bio: 'Enthusiastic first-year member focused on technology and computing.',
    skills: [],
    avatarColor: 'bg-pink-600 text-white',
    imageUrl: '',
    category: 'member'
  }
];

export const INITIAL_TRIPS: Trip[] = [
  {
    id: 't1',
    title: 'National Tech Summit & Exhibition',
    location: 'Yangon Science & Tech Convention Center',
    date: 'February 12, 2026',
    category: 'summit',
    description: 'A study excursion to witness the latest breakthroughs in local technology industries, enterprise networking equipment, and student project competitions.',
    imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 't2',
    title: 'CEIT Cybersecurity Bootcamp Weekend',
    location: 'Cyber Range Lab / Mountain Retreat',
    date: 'April 05, 2026',
    category: 'study',
    description: 'A hands-on, intensive weekend covering real-time defense simulations, capture-the-flag competitions, and interactive threat analysis led by professional security experts.',
    imageUrl: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 't3',
    title: 'Smart Greenhouse IoT Social Project',
    location: 'Greenfield Agricultural Community Center',
    date: 'May 18, 2026',
    category: 'social',
    description: 'A student-led community service trip to design, assemble, and deploy micro-controlled soil humidity sensors and automatic drip irrigation for local farmers.',
    imageUrl: 'https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 't4',
    title: 'Network Operations Center (NOC) Tour',
    location: 'Telecom Headquarters & Cloud Datacenter',
    date: 'June 22, 2026',
    category: 'field',
    description: 'An exclusive field trip to observe server rack architecture, advanced hardware routers, cooling structures, and physical fiber terminal systems in action.',
    imageUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&q=80&w=600'
  }
];

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'p1',
    title: 'CEIT Student Voting App',
    description: 'A secure, digital voting platform designed specifically for class representative elections, survey polls, and major decision-making events. Built to prevent double votes.',
    status: 'Planning',
    progress: 0,
    tech: ['React', 'TypeScript', 'Local Auth', 'D3.js Visualization'],
    category: 'Featured Project',
    illustration: 'vote'
  },
  {
    id: 'p2',
    title: 'Smart Lab Booking & IoT Control',
    description: 'A web dashboard integrated with real-world sensor logs to schedule CEIT computer lab reservations and remotely manage lighting and air conditioning.',
    status: 'In Progress',
    progress: 45,
    tech: ['ESP32', 'WebSockets', 'Tailwind', 'Express'],
    category: 'Web & IoT',
    illustration: 'lab'
  },
  {
    id: 'p3',
    title: 'Student Resource & Archive Hub',
    description: 'A collaborative, student-sourced cloud drive containing neatly organized lecture slideshows, textbook chapters, past test papers, and programming guides.',
    status: 'Completed',
    progress: 100,
    tech: ['Next.js', 'Tailwind CSS', 'Cloud Storage', 'Markdown'],
    category: 'Education Platform',
    illustration: 'archive'
  },
  {
    id: 'p4',
    title: 'Campus Weather & Air Quality Node',
    description: 'Solar-powered physical telemetry station measuring PM2.5, humidity, and temperature. Sends real-time data feeds straight to the student portal.',
    status: 'In Progress',
    progress: 75,
    tech: ['Sensors', 'LoRaWAN', 'Python Data Processing', 'React Graphs'],
    category: 'Hardware & IoT',
    illustration: 'weather'
  }
];
