/**
 * Frequently used / breached passwords (lower-cased), compiled from public "most common passwords" lists.
 * Used only locally to warn about guessable passwords.
 */
const RAW = `
123456 password 123456789 12345678 12345 qwerty 1234567 111111 1234567890 123123 abc123 1234 password1 iloveyou 1q2w3e4r 000000
qwerty123 zaq12wsx dragon sunshine princess letmein 654321 monkey 27653 1qaz2wsx 123321 qwertyuiop superman asdfghjkl
123qwe football baseball welcome admin master hello freedom whatever qazwsx trustno1 shadow michael charlie jennifer
hunter batman starwars login passw0rd 666666 121212 7777777 888888 555555 112233 159753 987654321 999999 123654 147258369
696969 mustang access flower hottie loveme zxcvbnm zxcvbn asdfgh asdf1234 qwer1234 q1w2e3r4 q1w2e3r4t5 1q2w3e 1qaz2wsx3edc
pass pass123 pass1234 password123 password12 password! passw0rd1 p@ssw0rd p@ssword p4ssword pa55word passwort motdepasse
contraseña senha parola salasana wachtwoord haslo heslo jelszo sifre lozinka geslo parool
admin123 administrator root toor test test123 testing guest user default changeme secret secret123 letmein123 temp temp123
qwerty1 qwerty12 qwertyu qwerty1234 azerty azertyuiop asdfghjkl1 asdf asdf123 zxcv zxcvb 1234qwer 12qwaszx 1qazxsw2 zaq1xsw2
111111111 11111111 1111111 11111 1111 0000 00000 0000000 00000000 1111111111 2222 222222 3333 333333 4444 444444 5555 6666
7777 777777 8888 88888888 9999 99999999 123 1234 12345 123456 1234567 12345678 123456789 1234567890 0987654321 09876 987654
98765 87654321 54321 4321 321 123abc abc abcd abcd1234 abcdef abcdefg abcdefgh abc12345 a123456 a12345 a1b2c3 a1b2c3d4 aaaaaa
aaa111 qqqqqq wwwwww zzzzzz xxxxxx 102030 101010 202020 123098 112211 121314 131313 141414 151515 161616 171717 181818 191919
1122 11223344 123qweasd qweasd qweasdzxc 1q2w3e4r5t 1q2w3e4r5t6y qazxsw edcrfv rfvtgb tgbyhn poiuytrewq mnbvcxz lkjhgfdsa
iloveyou1 iloveyou2 iloveu iluvu loveyou lovely lover loving love love123 love12 love1234 mylove baby babygirl babyboy
princess1 angel angel1 angels angelina beautiful sweet sweetie sweetheart honey honey1 sugar candy cookie cupcake butterfly
summer winter spring autumn sunshine1 rainbow flower1 daisy rose lily jasmine tulip cherry banana apple orange lemon mango
monkey1 tiger lion eagle falcon dolphin bear panda puppy kitten cat dog doggy horse pony bunny chicken turtle snake dragon1
superman1 batman1 spiderman ironman hulk thor wolverine pokemon pikachu naruto goku mario zelda minecraft fortnite roblox
starwars1 startrek matrix trinity neo gandalf frodo hobbit harrypotter hermione voldemort jedi yoda vader skywalker
football1 soccer basketball baseball1 hockey tennis golf cricket rugby boxing nascar yankees cowboys lakers chelsea
liverpool arsenal manutd barcelona realmadrid juventus messi ronaldo jordan23 jordan kobe lebron
michael1 jessica ashley amanda daniel joshua matthew andrew christopher thomas robert william david james john joseph
charles richard jordan1 jennifer1 michelle nicole elizabeth sarah hannah emily samantha stephanie heather melissa
tigger pepper ginger buster max maxwell lucky charlie1 bailey rocky shadow1 sammy molly buddy coco oscar toby jack
killer hacker ninja pirate soldier warrior hunter1 sniper ranger knight wizard merlin legend hero champion winner
qwerty! password1! welcome1 welcome123 welcome1! hello123 hello1 helloworld hi hey hiya hola bonjour ciao namaste
whatever1 nothing something anything everything forever forever1 always never maybe yes no okay ok
computer internet google yahoo facebook twitter instagram youtube apple123 samsung nokia iphone android windows linux
microsoft office dell lenovo sony nintendo playstation xbox xbox360 gamer gaming player player1
money money123 cash rich dollar bitcoin crypto lucky7 luckyone 777 13 69 420 007 jamesbond bond007
god jesus jesus1 christ heaven angel123 blessed faith hope grace church bible amen trinity1 lord
india india123 bharat hindustan mumbai delhi bangalore chennai kolkata pune hyderabad jaipur
krishna ganesh shiva ram sairam omsairam jaimatadi jaihind vandemataram
pakistan karachi lahore london paris berlin tokyo moscow newyork chicago boston dallas texas florida california
america usa canada mexico brazil germany france italy spain russia china japan korea australia england scotland
qwerty7 qwerty11 qwerty01 qwerty321 qwertyui qwertz qwertzuiop ytrewq asdfg asdfgh1 asdfghj zxcvbn1 zxcvbnm1
passpass pass1 password2 password3 password01 password11 password99 password2020 password2021 password2022 password2023
password2024 password2025 password2026 summer2020 summer2021 summer2022 summer2023 summer2024 summer2025 winter2024
winter2025 spring2025 autumn2025 january february march april may june july august september october november december
monday tuesday wednesday thursday friday saturday sunday
2000 2001 2002 2003 2004 2005 2010 2015 2020 2021 2022 2023 2024 2025 2026 1980 1985 1987 1988 1989 1990 1991 1992 1993
1994 1995 1996 1997 1998 1999 19901990 20002000
letmein1 letmein! open opensesame access1 access123 enter entry login1 login123 logon signin user1 user123 username
master1 master123 boss chief captain leader king queen prince princess123 royal lady lord1 sir
abc123456 abcd123 abc1234 a1234567 aa123456 aa12345678 qq123456 q123456 q1234567 z123456 1a2b3c 1a2b3c4d
asd123 asd qwe qwe123 qweqwe qwe12345 zxc zxc123 zxcasd zxcasdqwe 123asd 123qwe123 qwe123qwe 147258 147852 159357
258456 321654 456123 456789 741852 741852963 789456 789456123 852456 963852741 951753 753951 147896325 123654789
iloveyou! ilovegod ilovemom ilovedad ilovemyself ihateyou fuckyou fuckoff shit damn bitch asshole bastard
sexy sexy123 hottie1 hot hotstuff naughty kiss kisses hugs xoxo smile happy happy123 happiness funny lol lmao
cool cool123 coolguy awesome amazing perfect super superstar star stars star123 moon sun sky ocean sea beach island
fire water earth wind air storm thunder lightning blizzard snow snowball frost ice icecream chocolate vanilla
pizza burger cheese bacon coffee tea beer vodka whiskey wine party
school student teacher college university class homework study science math english history
mother father mom dad mommy daddy brother sister family friends friend bestfriend family123
lovers1 password7 password8 password9 pa$$word pa$$w0rd p@$$w0rd p@ss1234 p@55w0rd passw0rd! passw0rd123 password@123
admin@123 admin1 admin12 admin1234 admin2024 administrator1 root123 toor123 rootroot test1 test12 test1234 tester
demo demo123 sample example qa dev developer devops sysadmin oracle mysql postgres database server
cisco router modem network wifi wireless internet1 hotspot
trustme trustno1! iamthebest iamgod imcool icecream1 ilovepizza
12341234 12121212 11112222 11223344 12344321 123123123 123321123 1212 121212121 1313 131313131 2121 212121 2323 232323
2468 24682468 1357 13579 135790 97531 0123 01234 012345 0123456 01234567 012345678 0123456789
aaaa aaaaa aaaaaaa aaaaaaaa abcabc abc123abc asdasd asdasd123 qweasd123 zxczxc qwaszx 1qa2ws3ed 1qaz 2wsx 3edc
q1w2e3 q1w2e3r4t5y6 1qazxsw23edc zaq12wsxcde3 !qaz2wsx !qaz@wsx 1qaz@wsx 1qaz!qaz qazwsxedc qazwsx123
master12 dragon12 dragon123 monkey12 monkey123 shadow12 shadow123 sunshine12 sunshine123 princess12 football12
football123 baseball12 baseball123 superman12 superman123 batman12 batman123 charlie12 charlie123 michael12 michael123
jordan123 thomas123 hunter12 hunter123 killer123 hello12 welcome12 secret1 secret12 secret1234 private privacy
security secure secure123 safety protect protected guard shield fortress
lovelove loveme1 loveyou1 loveyou2 lover1 iloveu2 forever21 together alwaysandforever soulmate
blink182 metallica nirvana slipknot eminem 50cent tupac beatles queen1 elvis madonna rihanna beyonce
mustang1 ferrari porsche bmw mercedes audi honda toyota nissan ford chevy corvette camaro harley yamaha suzuki
tigers lions bears eagles hawks falcons cowboys1 raiders steelers packers patriots giants jets dolphins
qwertyuiop1 asdfghjkl; zxcvbnm, 1qw23er4 1q2w3e4r5 12qw34er 1234asdf asdf1234! qwer4321 4321rewq
`;

export const COMMON_PASSWORDS = new Set(RAW.split(/\s+/).filter(Boolean).map((p) => p.toLowerCase()));

/** Keyboard rows for walk detection. */
export const KEYBOARD_ROWS = ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./', '1qaz2wsx3edc4rfv5tgb6yhn7ujm8ik,9ol.0p;/'];
