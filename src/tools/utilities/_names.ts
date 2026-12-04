/** Embedded name lists for the random name generator (common names, no personal data). */
export interface NameSet {
  label: string;
  male: string;
  female: string;
  last: string;
}
export const NAME_SETS: Record<string, NameSet> = {
  en: {
    label: 'English (US / UK)',
    male: 'James John Robert Michael William David Richard Joseph Thomas Charles Daniel Matthew Anthony Mark Andrew Joshua Ryan Nathan Oliver Jack Harry George Noah Liam Ethan Samuel Benjamin Henry Lucas Owen',
    female: 'Mary Patricia Jennifer Linda Elizabeth Barbara Susan Jessica Sarah Karen Emily Emma Olivia Sophia Ava Isabella Mia Charlotte Amelia Grace Chloe Lily Hannah Ella Lucy Ruby Abigail Madison Zoe Evelyn',
    last: 'Smith Johnson Williams Brown Jones Miller Davis Wilson Anderson Taylor Thomas Moore Martin Jackson Thompson White Harris Clark Lewis Walker Hall Allen Young King Wright Scott Green Baker Adams Nelson Hill Campbell Mitchell Roberts Carter Evans Turner Parker Collins Edwards',
  },
  hi: {
    label: 'Indian (North)',
    male: 'Aarav Vivaan Aditya Arjun Reyansh Ayaan Krishna Ishaan Shaurya Atharv Rohan Rahul Amit Vikram Karan Manish Sandeep Anil Rajesh Suresh Deepak Nikhil Varun Harsh Yash Kunal Abhishek Siddharth Pranav Dev',
    female: 'Aadhya Ananya Diya Saanvi Pari Anika Navya Myra Kavya Ishita Priya Neha Pooja Sneha Riya Shreya Anjali Divya Kiran Meera Nisha Swati Tanvi Simran Aishwarya Radhika Sakshi Muskan Kritika Sanya',
    last: 'Sharma Verma Gupta Singh Kumar Agarwal Jain Mehta Shah Patel Malhotra Kapoor Chopra Bansal Joshi Mishra Pandey Tiwari Saxena Srivastava Chauhan Yadav Rathore Bhatia Arora Sethi Khanna Goel Mittal Trivedi',
  },
  'in-s': {
    label: 'Indian (South)',
    male: 'Arjun Karthik Vignesh Surya Pradeep Ramesh Senthil Balaji Ganesh Harish Manoj Prakash Rajkumar Sathish Venkat Srinivas Naveen Dinesh Ajay Aravind Gautham Hari Kiran Mahesh Nithin Rohit Sanjay Vishnu Anand Madhavan',
    female: 'Lakshmi Priya Divya Kavya Deepa Meena Revathi Saranya Anitha Keerthi Nandini Pavithra Sangeetha Swathi Vidya Bhavana Gayathri Harini Janani Malini Nithya Padma Ramya Shalini Sowmya Sruthi Uma Vaishnavi Yamini Aparna',
    last: 'Iyer Iyengar Reddy Naidu Nair Menon Pillai Rao Krishnan Subramanian Raman Venkatesh Shetty Hegde Kamath Gowda Murthy Chandran Raghavan Swamy Narayanan Balakrishnan Varma Kurup Panicker Sastry Bhat Prasad Rajan Sundaram',
  },
  es: {
    label: 'Spanish / Latin American',
    male: 'Santiago Mateo Sebastián Leonardo Matías Diego Alejandro Daniel Nicolás Gabriel Lucas Hugo Martín Pablo Javier Carlos Manuel Andrés Miguel José Luis Juan Fernando Emiliano Tomás Rafael Adrián Iván Álvaro Bruno',
    female: 'Sofía Valentina Isabella Camila Lucía Martina Paula Daniela Mariana Gabriela Elena Julia Sara Victoria Ximena Natalia Andrea Carmen Laura Ana María Valeria Renata Abril Emilia Florencia Regina Catalina Alma Inés',
    last: 'García Rodríguez Martínez López González Hernández Pérez Sánchez Ramírez Torres Flores Rivera Gómez Díaz Cruz Morales Reyes Gutiérrez Ortiz Jiménez Ruiz Vargas Castillo Romero Mendoza Silva Castro Navarro Herrera Medina',
  },
  pt: {
    label: 'Portuguese / Brazilian',
    male: 'Miguel Arthur Gael Heitor Theo Davi Gabriel Bernardo Samuel João Pedro Lucas Rafael Gustavo Felipe Mateus Bruno Thiago Vinícius Leonardo Caio Diogo Rodrigo André Tiago Henrique Eduardo Ricardo Marcelo Fábio',
    female: 'Helena Alice Laura Maria Valentina Heloísa Manuela Júlia Sofia Isabela Beatriz Mariana Ana Clara Larissa Camila Fernanda Gabriela Letícia Carolina Bianca Rafaela Luana Natália Vitória Leonor Inês Matilde Carla Patrícia',
    last: 'Silva Santos Oliveira Souza Rodrigues Ferreira Alves Pereira Lima Gomes Costa Ribeiro Martins Carvalho Almeida Lopes Soares Fernandes Vieira Barbosa Rocha Dias Nascimento Andrade Moreira Nunes Marques Machado Mendes Freitas',
  },
  fr: {
    label: 'French',
    male: 'Gabriel Léo Raphaël Louis Lucas Jules Adam Arthur Hugo Nathan Paul Tom Théo Victor Antoine Baptiste Clément Mathis Maxime Nicolas Pierre Julien Thomas Romain Alexandre Étienne Olivier Benoît Simon Rémi',
    female: 'Jade Louise Emma Alice Ambre Lina Rose Chloé Léa Manon Camille Juliette Inès Sarah Zoé Clara Margaux Mathilde Pauline Élise Anaïs Océane Lucie Charlotte Amélie Céline Hélène Isabelle Noémie Justine',
    last: 'Martin Bernard Dubois Thomas Robert Richard Petit Durand Leroy Moreau Simon Laurent Lefèbvre Michel Garcia David Bertrand Roux Vincent Fournier Morel Girard André Lefèvre Mercier Dupont Lambert Bonnet François Martinez',
  },
  de: {
    label: 'German',
    male: 'Noah Ben Paul Leon Finn Elias Felix Lukas Jonas Luis Maximilian Henry Emil Theo Anton Jakob Moritz Niklas Tim Jan Tobias Stefan Matthias Andreas Sebastian Florian Johannes Markus Philipp Dominik',
    female: 'Emilia Hannah Mia Sophia Emma Lina Mila Ella Clara Lea Marie Leni Anna Lena Laura Johanna Sarah Katharina Julia Lisa Franziska Paula Charlotte Greta Ida Frieda Nele Maja Theresa Sabine',
    last: 'Müller Schmidt Schneider Fischer Weber Meyer Wagner Becker Schulz Hoffmann Schäfer Koch Bauer Richter Klein Wolf Schröder Neumann Schwarz Zimmermann Braun Krüger Hofmann Hartmann Lange Schmitt Werner Krause Meier Lehmann',
  },
  it: {
    label: 'Italian',
    male: 'Leonardo Francesco Alessandro Lorenzo Mattia Andrea Gabriele Riccardo Tommaso Edoardo Matteo Giuseppe Antonio Marco Luca Giovanni Davide Federico Pietro Simone Stefano Paolo Roberto Salvatore Nicola Fabio Vincenzo Daniele Emanuele Massimo',
    female: 'Sofia Aurora Giulia Ginevra Alice Beatrice Emma Vittoria Ludovica Chiara Martina Francesca Sara Giorgia Anna Elena Valentina Federica Alessia Camilla Elisa Silvia Paola Laura Bianca Noemi Gaia Arianna Rebecca Viola',
    last: 'Rossi Russo Ferrari Esposito Bianchi Romano Colombo Ricci Marino Greco Bruno Gallo Conti De Luca Mancini Costa Giordano Rizzo Lombardi Moretti Barbieri Fontana Santoro Mariani Rinaldi Caruso Ferrara Galli Martini Leone',
  },
  ja: {
    label: 'Japanese',
    male: 'Haruto Sota Yuto Riku Ren Hinata Minato Yamato Sora Kaito Takumi Kenta Daiki Shota Ryota Yuki Kazuki Naoki Hiroshi Takeshi Kenji Satoshi Akira Ryo Shun Kota Yusuke Tatsuya Daisuke Masato',
    female: 'Himari Hina Yua Sakura Ichika Akari Sara Yui Aoi Rin Mei Mio Yuna Hana Saki Nanami Ayaka Misaki Haruka Yuka Emi Kana Mai Natsuki Riko Aya Chihiro Asuka Kaori Yoko',
    last: 'Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki Yamaguchi Matsumoto Inoue Kimura Hayashi Shimizu Yamazaki Mori Abe Ikeda Hashimoto Ishikawa Ogawa Fujita Okada Goto Hasegawa',
  },
  zh: {
    label: 'Chinese (pinyin)',
    male: 'Wei Hao Jun Ming Lei Jie Tao Qiang Yong Jian Bo Chen Hui Kai Long Peng Rui Tian Xin Yu Zhen Zihan Haoran Yichen Zixuan Junjie Haoyu Mingze Jiahao Yifan',
    female: 'Fang Jing Li Mei Na Xia Yan Ying Hua Lan Ling Qing Xue Yue Zhen Xinyi Yutong Zihan Yuxi Shiyu Jiayi Ruoxi Mengyao Xiaoling Wanting Yiran Siqi Yuhan Jiaxin Huimin',
    last: 'Wang Li Zhang Liu Chen Yang Huang Zhao Wu Zhou Xu Sun Ma Zhu Hu Guo He Gao Lin Luo Zheng Liang Xie Song Tang Han Feng Deng Cao Peng',
  },
  ar: {
    label: 'Arabic',
    male: 'Mohammed Ahmed Ali Omar Youssef Hassan Hussein Khalid Ibrahim Abdullah Mahmoud Mustafa Karim Tariq Samir Faisal Hamza Bilal Nasser Rami Ziad Adel Fadi Majid Yasser Sami Walid Anas Zayd Idris',
    female: 'Fatima Aisha Maryam Layla Noor Zainab Sara Amira Huda Yasmin Leila Salma Rania Dina Hana Mona Reem Lina Nadia Samira Jamila Farah Rasha Lubna Iman Asma Nour Malak Jana Rahaf',
    last: 'Al-Sayed Haddad Khalil Mansour Nasser Saleh Hussein Ibrahim Farouk Aziz Rahman Qasim Hamdan Yousef Hakim Darwish Jaber Suleiman Bakr Najjar Karam Sabbagh Shami Masri Khoury Hijazi Zaidan Abboud Salem Toumi',
  },
  ru: {
    label: 'Russian / Slavic (Latin)',
    male: 'Alexander Mikhail Ivan Dmitry Maxim Artem Sergey Andrei Nikita Vladimir Pavel Alexei Yegor Kirill Roman Oleg Igor Viktor Boris Yuri Denis Anton Konstantin Stanislav Timur Gleb Ilya Fyodor Matvei Arseny',
    female: 'Anastasia Maria Daria Anna Sofia Polina Victoria Elizaveta Ekaterina Ksenia Olga Tatiana Natalia Irina Svetlana Elena Yulia Alina Valeria Veronika Milana Alisa Vera Nadezhda Lyudmila Galina Marina Oksana Ulyana Kristina',
    last: 'Ivanov Smirnov Kuznetsov Popov Vasiliev Petrov Sokolov Mikhailov Novikov Fedorov Morozov Volkov Alekseev Lebedev Semenov Egorov Pavlov Kozlov Stepanov Nikolaev Orlov Andreev Makarov Nikitin Zakharov Zaitsev Soloviev Borisov Yakovlev Grigoriev',
  },
  ng: {
    label: 'Nigerian / West African',
    male: 'Chinedu Emeka Oluwaseun Tunde Babajide Femi Ifeanyi Obinna Chukwuemeka Segun Kelechi Uchenna Adebayo Kayode Nnamdi Ayodele Dapo Gbenga Ikenna Olumide Musa Ibrahim Abubakar Yusuf Kwame Kofi Kojo Yaw Kwabena Sani',
    female: 'Ngozi Chiamaka Adaeze Funmilayo Folake Yetunde Amaka Chinonso Ifeoma Nkechi Bukola Temitope Oluwaseyi Adaora Uchechi Zainab Aisha Hauwa Halima Efua Ama Akosua Abena Esi Adwoa Kemi Tolu Bisi Nneka Ebere',
    last: 'Okafor Okonkwo Adeyemi Ogunleye Balogun Eze Nwosu Obi Olawale Adebayo Chukwu Ibe Afolabi Bello Danjuma Mensah Asante Owusu Boateng Agyeman Okoro Uche Abiodun Ogundipe Oyelaran Akande Lawal Usman Abdullahi Ojo',
  },
};
