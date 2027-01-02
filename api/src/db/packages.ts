import { and, eq, isNull } from "drizzle-orm";
import type { PackagePlan, QuoteStep, QuoteStop } from "../modules/quotes/quotes.types";
import { db } from "./index";
import { cities, packages, places } from "./schema";

// npm run db:packages
// Adds five trips that the office sold before, the places in them, and one line about each place.
// It only adds what is missing. Nothing that someone wrote is changed, so you can run it twice.

const aboutPlaces: Record<string, Record<string, string>> = {
  Bhubaneswar: {
    "Lingaraj Temple":
      "The largest and most important temple of Bhubaneswar, built in the 11th century for Lord Shiva. Its tower is about 55 metres high and is a masterpiece of Kalinga architecture. The daily rituals have gone on here for about a thousand years.",
    "Mukteswar Temple":
      "A small and beautiful 10th-century temple of Lord Shiva, often called the gem of Odisha architecture. Look at the carved stone arch at the entrance, the torana. It is the most famous one in Odisha.",
    "Kedargouri Temple":
      "An old temple for Lord Shiva and Goddess Gouri, a short walk from Mukteswar. People come here to pray for a happy marriage. A natural spring fills the pond next to it.",
    "Rajarani Temple":
      "An 11th-century temple of red and gold sandstone, called Rajarani stone. It is known for its fine carvings of dancers, couples and the guardians of the eight directions. It stands in a quiet green garden.",
    "Parshurameswar Temple":
      "One of the oldest temples of the city, from the 7th century. The walls are covered with carvings of Lord Shiva and scenes from old stories. It is small, and you can see every detail from close by.",
    "Khandagiri and Udayagiri Caves":
      "Two hills with caves that were cut from the rock for Jain monks about 2,000 years ago, in the time of King Kharavela. See the carved Rani Gumpha and the old inscription in the Hathi Gumpha. From the top you look over the whole city.",
    "ISKCON Temple":
      "A peaceful temple of Lord Krishna and Lord Balaram in the middle of the city. Come for the kirtan and the evening aarti, and sit for a while in the clean and quiet hall.",
    "Odisha State Museum":
      "The history of Odisha under one roof. See old sculptures, coins, weapons, paintings and one of the largest collections of palm-leaf manuscripts in India. The museum is closed on Monday.",
    "Tribal Museum":
      "Learn how the tribes of Odisha live. See their jewellery, clothes, tools and musical instruments, and walk between real tribal houses in the garden. The museum is closed on Monday.",
    Kalabhoomi:
      "The Odisha Crafts Museum, in a large and beautiful open building. See handlooms, masks, pottery, paintings and stone carving, and learn how the artists work. There is also a shop with crafts to take home.",
    "Nandankanan Zoo":
      "A large zoo and botanical garden in the forest, with a lake in the middle. It is famous for its white tigers, and was the first zoo in the world to breed black tigers. You can also take a safari to see the animals from close by. The zoo is closed on Monday.",
    "Dhauli Shanti Stupa":
      "The white Peace Pagoda on a hill next to the Daya river. Emperor Ashoka fought the Kalinga War near here, and then gave up war and followed the path of Buddha. See the old rock inscription and the wide view over the fields.",
    "Ekamra Haat":
      "An open-air market where the artists of Odisha sell their own work. Look for handwoven sarees, Pattachitra paintings, silver filigree and stone and wood carvings. There are also food stalls with Odia dishes.",
    "Ram Mandir":
      "A tall and well-known temple of Lord Ram, Goddess Sita and Lord Lakshman in the centre of the city. The evening aarti is a good time to visit, when the temple is full of light.",
    "64 Yogini Temple, Hirapur":
      "A rare round temple from the 9th century, without a roof, in a small village near Bhubaneswar. Inside the circle stand the stone figures of 64 yoginis. It tells about the old Tantric worship of the goddess.",
    "Bindu Sagar Lake":
      "The large holy lake next to the Lingaraj Temple. People believe that it holds water from every holy river of India. In the evening you can walk along the water and see the old temples around it.",
  },
  Puri: {
    "Puri Shree Mandir":
      "The temple of Lord Jagannath, one of the four holy Dhams of India, where He lives with Lord Balabhadra and Goddess Subhadra. Between 5:00 and 6:00 pm you can see how a priest climbs the temple tower to change the flag. Mobile phones, cameras and leather items are not allowed inside.",
    "Gundicha Temple":
      "The garden house of Lord Jagannath. Every year during the Rath Yatra, Lord Jagannath, Lord Balabhadra and Goddess Subhadra come here on their great chariots and stay for about a week. It lies in a quiet and green garden.",
    "Narendra Pond":
      "The largest holy pond of Puri, with a small temple in the water. During the Chandan Yatra in summer, the gods come here every evening for a boat ride.",
    "Bedi Hanuman Temple":
      "A small temple near the sea. The story says that Lord Hanuman guards the town from the waves, and that he was chained here so that he would not leave his post. Bedi means chain.",
    "Lokanath Temple":
      "One of the oldest Shiva temples of Puri. The Shiva Linga stays under water for most of the year, and is seen in full only before Maha Shivaratri. The people of Puri come here to pray for good health.",
    "Omkareswar Temple":
      "A quiet temple of Lord Shiva, away from the crowd. A good place for a short prayer and a few silent minutes.",
    "Shankaracharya Matha":
      "The Govardhan Matha, one of the four great mathas that Adi Shankaracharya founded in the four corners of India. It is close to the sea and is still an important place of learning.",
    "Swargadwar Beach Aarti":
      "Swargadwar means the gate to heaven. In the evening people gather on the beach with lamps, songs and prayers to the sea. After that, enjoy the lively beach market.",
    "Golden Sea Beach":
      "A long beach with golden sand, close to most hotels. Walk along the water, take a bath in the sea, or see the sun come up. In the evening there are snacks, camel rides and small shops.",
    "Blue Flag beach":
      "One of the first beaches in India with the international Blue Flag, a sign for clean water and safety. It has guards, clean toilets, changing rooms and seats in the shade. A good place for families.",
    "Pipili Applique Market":
      "The village of Pipili is famous all over India for its applique work. Artists cut and stitch coloured cloth into lanterns, umbrellas, bags and wall hangings. The canopies for the chariots of Puri are made in the same way.",
    "Raghurajpur Handicraft Village":
      "A heritage village where nearly every family is a family of artists. See how they make Pattachitra paintings, palm-leaf engravings, masks and wooden toys at home. You can talk with the artists and buy from them directly.",
    "Sakhigopal Temple":
      "A famous temple of Lord Krishna at Satyabadi, between Bhubaneswar and Puri. The story says that Lord Gopal walked here Himself to be a witness for a young man. Many people say that a visit to Puri is complete only after this temple.",
    "Alarnath Temple":
      "A temple of Lord Vishnu at Brahmagiri, near Puri. After the bathing festival Lord Jagannath rests for two weeks and nobody can see Him. In that time the devotees come here for darshan. The temple is also known for its kheer prasad.",
    "Bimala Devi Temple":
      "The temple of Goddess Bimala stands inside the Jagannath Temple and is one of the important Shakti Peethas. The food for Lord Jagannath becomes Mahaprasad only after it is offered to Her.",
    "Mahaprasad at Ananda Bazar":
      "Ananda Bazar is the large food market inside the Jagannath Temple. Here people of all castes sit together and eat the Mahaprasad, the holy food of the Lord. It is cooked in clay pots over wood fires, in one of the largest kitchens in the world.",
    "Shree Mandir Heritage Corridor":
      "The wide and open walking path around the Jagannath Temple. From here you have a clear view of the temple and its walls. It is most beautiful in the evening, when the lights are on.",
    "Grand Road Market":
      "The wide road in front of the temple, where the chariots roll during the Rath Yatra. On both sides are shops with gifts, prasad, sweets, handloom and handicrafts. A good place for your shopping.",
  },
  Konark: {
    "Sun Temple":
      "A UNESCO World Heritage Site from the 13th century, built for the Sun God Surya. The temple is a giant stone chariot with 24 carved wheels and seven horses. The wheels work as sundials, and a guide can read the time from the shadow.",
    "Ramchandi Temple":
      "The temple of Goddess Ramchandi, who protects Konark. It stands at a beautiful and quiet spot, where the Kusabhadra river flows into the Bay of Bengal. You can walk on the sand between the river and the sea.",
    "Chandrabhaga Beach":
      "A clean and quiet beach, about 3 km from the Sun Temple. It is known for its sunrise and its golden sand. Every year in Magha month thousands of people take a holy bath here.",
    "Sand Art Museum":
      "Large sculptures made only of sand and water, by the sand artists of Odisha. A nice stop for photos, and children like it too.",
    "Konark Archaeological Museum":
      "Statues and carved stones that fell from the Sun Temple are kept here. You can see the details from close by, and understand better how the temple once looked.",
  },
  Cuttack: {
    "Barabati Fort":
      "The old fort of the kings of Odisha, next to the Mahanadi river. The stone gate, the wide moat and the mound of the nine-storey palace are still there. It is the most important landmark of Cuttack.",
    "Cuttack Chandi Temple":
      "The temple of Maa Cuttack Chandi, the goddess who protects the city. She is one of the most loved goddesses of Odisha, and the temple is full of life during Durga Puja.",
    "Netaji Birth Place Museum":
      "The family house where Netaji Subhas Chandra Bose was born on 23 January 1897. The rooms show his letters, photos, clothes and furniture, and tell the story of his life and his fight for freedom.",
    "Dhabaleswar Temple and Hanging Bridge":
      "An old temple of Lord Shiva on an island in the Mahanadi river. A long hanging bridge goes over the water to the island. The view over the river is wide and peaceful.",
    "Odisha State Maritime Museum":
      "In old times traders from Odisha sailed to Bali, Java and Sri Lanka. This museum in an old river workshop shows their boats, machines and sea routes. It is next to the Mahanadi river.",
  },
  Chilika: {
    Satapada:
      "The place on Chilika Lake where the boats to the dolphins start. You sit close to the water and see fishing boats, small islands and many birds.",
    "Dolphin Point":
      "Take a boat on Chilika Lake to see the rare Irrawaddy dolphins. They live free in the lake, and come up to breathe while you watch quietly from the boat.",
    "Sea Mouth":
      "The place where the lake opens into the Bay of Bengal. On one side you see the calm water of the lake, and on the other side the waves of the sea. You can walk on the clean sand between them.",
    "Rajhans Island":
      "A long and quiet strip of white sand between the lake and the sea. There are few people here, so it is a good place for a walk and for photos.",
    "Red Crab Island":
      "Hundreds of small red crabs run over the sand here. Walk slowly, because they go into their holes as soon as they feel you coming.",
    "Kalijai Temple":
      "The temple of Goddess Kalijai stands on a small rocky island in the lake. The fishermen pray to Her for a safe trip before they go out on the water. You reach it by boat.",
    Mangalajodi:
      "A wetland at the north side of Chilika Lake, and a paradise for birds. Sit in a silent country boat between the reeds and see pintails, ruddy shelducks, ibises, herons and kingfishers. Most birds are here from November to February.",
  },
  Jajpur: {
    "Maa Biraja Temple":
      "One of the important Shakti Peethas of India, in the old town of Jajpur. Here the goddess has two arms, which is rare. People also come here to offer pinda for their ancestors.",
    "Dashaswamedha Ghat":
      "Holy steps on the Baitarani river. The story says that Lord Brahma did ten great horse sacrifices here. A bath in the river is believed to wash away sins.",
    "Chhatia Bata":
      "A temple of Lord Jagannath and Lord Balabhadra between Cuttack and Jajpur. It is linked with Kalki, the last avatar of Lord Vishnu, and with the old prophecies of the Malika.",
  },
  Berhampur: {
    "Maa Tara Tarini Temple":
      "One of the four oldest Shakti Peethas of India, on top of a hill about 700 feet high. The twin goddesses Tara and Tarini are worshipped here. From the temple you have a wonderful view over the Rushikulya river.",
    "Gopalpur Sea Beach":
      "A calm and beautiful beach town that was once a busy harbour. See the old lighthouse, walk along the sea, and look at the small shops on the beach.",
    "Tampara Lake":
      "A long and quiet fresh-water lake near Chhatrapur, close to the sea. You can go on the water by boat, or sit in the shade next to the lake.",
  },
  Kolkata: {
    "Howrah Bridge":
      "The symbol of Kolkata: a giant steel bridge over the Hooghly river, built without nuts and bolts and opened in 1943. Thousands of people and cars cross it every day.",
    "Babu Ghat":
      "One of the old river ghats of Kolkata, from the 19th century. Sit by the Hooghly, see the boats go by, and feel the daily life of the city.",
    "Dakshineswar Kali Temple":
      "A large temple of Maa Kali on the bank of the Hooghly, built by Rani Rashmoni in 1855. Sri Ramakrishna lived and prayed here for many years. Twelve Shiva temples stand in a line along the river.",
    "Kalighat Kali Temple":
      "One of the 51 Shakti Peethas, and the most famous Kali temple of India. Devotees come from all over the country for the darshan of Maa Kali.",
    "Birla Mandir":
      "A modern temple of Lord Krishna and Radha, made of white marble and sandstone. Look at the fine carvings with scenes from the Bhagavad Gita. It is most beautiful in the evening light.",
    "Victoria Memorial":
      "A palace of white marble in a large green garden, opened in 1921. The museum inside shows paintings, weapons and old things from the time of the British. Eden Gardens, the famous cricket ground, is not far away.",
    "Netaji Bhawan":
      "The family home of Netaji Subhas Chandra Bose, now a museum. See his room, his letters and the car in which he escaped from house arrest in 1941.",
    "Eco Park":
      "A very large park around a lake in New Town. See copies of the seven wonders of the world, ride a boat or a bicycle, or just walk through the gardens.",
    "Mother's Wax Museum":
      "Life-size wax figures of leaders, film stars, singers and sports heroes. A nice place for photos with the whole family. It is next to Eco Park.",
  },
  Gangasagar: {
    "Gangasagar Sangam":
      "The holy place where the river Ganga meets the sea. Devotees take a holy dip here and do Pind Daan for the peace of their ancestors. It is one of the most important places of pilgrimage in India.",
    "Kapil Muni Temple":
      "The temple of the sage Kapil Muni, close to the bathing place. The story says that King Bhagirath brought the Ganga down to earth here to free the souls of his ancestors.",
  },
};

// ---- The five trips. Short to write, so they are easy to check. ----

const HOTEL = "HOTEL"; // the check-in goes here. Without it, they check in at the end of the day.

// "Sun Temple" is a place, "17:00 Sun Temple" has a time, "- Lunch" is a step without a place,
// and "> The largest lake" is a text about the whole day
type DayText = { title: string; steps: string[] };
type Trip = { title: string; arrival: string; departure: string; stops: [city: string | null, nights: number][]; days: DayText[] };

const day = (title: string, ...steps: string[]): DayText => ({ title, steps });

const temple = [
  "- In the evening we go to the temple of Lord Jagannath",
  "17:00 Puri Shree Mandir",
  "Bimala Devi Temple",
  "Mahaprasad at Ananda Bazar",
];
const aboutChilika =
  "> Chilika is the largest brackish water lake in Asia, between 900 and 1,100 square kilometres depending on the season. In 1981 it became the first wetland of India on the international Ramsar list. In winter birds come here from as far as Siberia.";
const chilika = [
  aboutChilika,
  "- Drive to Satapada, about 50 km from Puri, and take a boat on the lake. The boat ticket is paid there.",
  "Dolphin Point",
  "Sea Mouth",
  "Rajhans Island",
];
const marineDrive = "- Drive along the Marine Drive, about 35 km through the forest and next to the sea";
const beachTime = "- Free time at the beach, for a walk and some shopping";

const trips: Trip[] = [
  {
    title: "Puri, Chilika, Konark and Bhubaneswar",
    arrival: "Bhubaneswar airport",
    departure: "Bhubaneswar airport",
    stops: [["Puri", 2], ["Bhubaneswar", 2]],
    days: [
      day("Bhubaneswar to Puri", "Sakhigopal Temple", "Raghurajpur Handicraft Village", HOTEL, ...temple, "Gundicha Temple"),
      day("Puri, Chilika Lake, Puri", ...chilika, "- Drive back to Puri, with a stop on the way", "Alarnath Temple", "Blue Flag beach", beachTime),
      day(
        "Puri, Konark, Bhubaneswar",
        marineDrive,
        "Ramchandi Temple",
        "Chandrabhaga Beach",
        "Sun Temple",
        "- Lunch on the way. Then we drive on to Bhubaneswar, about 65 km.",
        "Dhauli Shanti Stupa",
        "64 Yogini Temple, Hirapur",
      ),
      day(
        "Bhubaneswar sightseeing",
        "Khandagiri and Udayagiri Caves",
        "Nandankanan Zoo",
        "- Lunch break",
        "Odisha State Museum",
        "Lingaraj Temple",
        "Mukteswar Temple",
        "- In the evening, time for shopping and Odia food",
        "Ekamra Haat",
      ),
      day("Going home"),
    ],
  },
  {
    title: "Puri, Chilika, Bhubaneswar and Gopalpur for a group",
    arrival: "Bhubaneswar railway station",
    departure: "Berhampur railway station",
    stops: [["Puri", 1], ["Bhubaneswar", 1], ["Berhampur", 1]],
    days: [
      day(
        "Bhubaneswar, Puri and Konark",
        HOTEL,
        "- Breakfast after the train journey",
        marineDrive,
        "Chandrabhaga Beach",
        "Sun Temple",
        "Ramchandi Temple",
        "- Back to Puri. From 3:00 to 6:00 pm is the best time for the temple.",
        "15:00 Puri Shree Mandir",
        "Mahaprasad at Ananda Bazar",
        "Shree Mandir Heritage Corridor",
        "Grand Road Market",
        "Lokanath Temple",
        "Golden Sea Beach",
        "Blue Flag beach",
        beachTime,
      ),
      day(
        "Puri, Chilika Lake, Bhubaneswar",
        ...chilika.slice(0, 4),
        "- After the lake we drive to Bhubaneswar, and stop on the way",
        "Raghurajpur Handicraft Village",
        "Sakhigopal Temple",
        "Dhauli Shanti Stupa",
        HOTEL,
        "Lingaraj Temple",
        "Bindu Sagar Lake",
        "Rajarani Temple",
        "Kedargouri Temple",
        "Mukteswar Temple",
        "- See the lights of the city in the evening, and try the famous Odia food",
      ),
      day(
        "Bhubaneswar to Berhampur",
        "10:00 Odisha State Museum",
        "Khandagiri and Udayagiri Caves",
        "Nandankanan Zoo",
        "- After the zoo we drive to Berhampur, about 180 km",
      ),
      day(
        "Tara Tarini and Gopalpur",
        "09:00 Maa Tara Tarini Temple",
        "Gopalpur Sea Beach",
        "- Time for the lighthouse, the beach and some shopping",
      ),
    ],
  },
  {
    title: "Puri, Bhubaneswar, Cuttack and the birds of Mangalajodi",
    arrival: "Bhubaneswar airport",
    departure: "Bhubaneswar airport",
    stops: [["Puri", 2], ["Bhubaneswar", 3]],
    days: [
      day(
        "Bhubaneswar, Konark, Puri",
        "Sun Temple",
        "Chandrabhaga Beach",
        "Ramchandi Temple",
        HOTEL,
        ...temple.slice(0, 3),
        "Grand Road Market",
        "Gundicha Temple",
        "Golden Sea Beach",
      ),
      day("Puri, Chilika Lake, Puri", ...chilika, "- Drive back to Puri, with a stop on the way", "Alarnath Temple", beachTime),
      day(
        "Puri to Bhubaneswar",
        "- Early in the morning you can go to the Jagannath Temple a second time",
        "Lokanath Temple",
        "Sakhigopal Temple",
        "Raghurajpur Handicraft Village",
        "Dhauli Shanti Stupa",
        HOTEL,
        "Ram Mandir",
        "Ekamra Haat",
        "- Time for shopping in the local market",
      ),
      day(
        "Bhubaneswar, zoo and Cuttack",
        "Nandankanan Zoo",
        "- Lunch break, then drive to Cuttack, about 30 km",
        "Dhabaleswar Temple and Hanging Bridge",
        "Netaji Birth Place Museum",
        "Cuttack Chandi Temple",
        "Odisha State Maritime Museum",
      ),
      day(
        "The birds of Mangalajodi",
        "- We leave as early as possible, because the birds are most active in the morning. It is about 2 hours by car.",
        "Mangalajodi",
        "- Boat safari through the reeds in a silent country boat",
        "- Nature walk on the hill to the viewpoint, with a wide view over Chilika Lake",
        "- Drive back to Bhubaneswar. The afternoon is free.",
      ),
      day(
        "Bhubaneswar sightseeing and going home",
        "Khandagiri and Udayagiri Caves",
        "ISKCON Temple",
        "Odisha State Museum",
        "- Lunch break",
        "Lingaraj Temple",
        "Mukteswar Temple",
        "Kedargouri Temple",
      ),
    ],
  },
  {
    title: "Puri, Bhubaneswar and Cuttack, last night in Puri",
    arrival: "Puri railway station",
    departure: "Puri railway station",
    stops: [["Puri", 2], ["Bhubaneswar", 3], ["Puri", 1]],
    days: [
      day("Arrival in Puri", "- Dinner and rest. The tour starts tomorrow morning."),
      day(
        "Puri, Konark, Puri",
        marineDrive,
        "Sun Temple",
        "Ramchandi Temple",
        "Chandrabhaga Beach",
        "Bedi Hanuman Temple",
        "- Back to the hotel to freshen up",
        ...temple,
        "Blue Flag beach",
      ),
      day(
        "Puri, Chilika Lake, Bhubaneswar",
        ...chilika,
        "- After the lake we drive to Bhubaneswar, and stop on the way",
        "Alarnath Temple",
        "Sakhigopal Temple",
        "Dhauli Shanti Stupa",
      ),
      day(
        "Bhubaneswar, zoo and Cuttack",
        "Nandankanan Zoo",
        "- Lunch break, then drive to Cuttack, about 30 km",
        "Dhabaleswar Temple and Hanging Bridge",
        "Barabati Fort",
        "Netaji Birth Place Museum",
      ),
      day(
        "Temples of Bhubaneswar",
        "Lingaraj Temple",
        "Mukteswar Temple",
        "Kedargouri Temple",
        "Rajarani Temple",
        "- Lunch break",
        "Odisha State Museum",
        "- In the evening, time for shopping and Odia food",
        "Ekamra Haat",
      ),
      day(
        "Bhubaneswar to Puri",
        "Khandagiri and Udayagiri Caves",
        "ISKCON Temple",
        "Kalabhoomi",
        "- Drive to Puri, about 65 km, with a stop for shopping",
        "Pipili Applique Market",
        HOTEL,
        "- Second visit to the temple of Lord Jagannath",
        "Puri Shree Mandir",
        "Golden Sea Beach",
      ),
      day("Going home"),
    ],
  },
  {
    title: "Kolkata, Gangasagar, Puri and Bhubaneswar",
    arrival: "Kolkata airport",
    departure: "Bhubaneswar railway station",
    stops: [["Kolkata", 1], [null, 1], ["Puri", 2], ["Bhubaneswar", 3]],
    days: [
      day(
        "Kolkata sightseeing",
        "Howrah Bridge",
        "Babu Ghat",
        "Dakshineswar Kali Temple",
        HOTEL,
        "Kalighat Kali Temple",
        "Birla Mandir",
        "Victoria Memorial",
        "Netaji Bhawan",
        "Eco Park",
        "Mother's Wax Museum",
      ),
      day(
        "Kolkata, Gangasagar, night train",
        "08:00 - We leave the hotel and drive to Kakdwip, about 95 km",
        "- Take the ferry to Kachuberia on Sagar Island. It takes about 30 minutes.",
        "- On the island a local bus or taxi brings you to the Sangam, about 45 km",
        "Gangasagar Sangam",
        "Kapil Muni Temple",
        "- Be back at the ferry before 3:00 pm, then drive to Kolkata",
      ),
      day(
        "Puri, Konark, Puri",
        HOTEL,
        marineDrive,
        "Ramchandi Temple",
        "Chandrabhaga Beach",
        "Sun Temple",
        "- Drive back to Puri, with a stop on the way",
        "Bedi Hanuman Temple",
        ...temple.slice(0, 3),
        "Shree Mandir Heritage Corridor",
        "Gundicha Temple",
        "Grand Road Market",
        beachTime,
      ),
      day(
        "Puri, Chilika Lake, Puri",
        ...chilika,
        "- Drive back to Puri",
        "Lokanath Temple",
        "- Second visit to the temple of Lord Jagannath",
        "Puri Shree Mandir",
        "Blue Flag beach",
        "Golden Sea Beach",
      ),
      day(
        "Puri, Jajpur, Bhubaneswar",
        "Dhauli Shanti Stupa",
        "- Drive to Jajpur, about 100 km from Bhubaneswar, to the Shakti Peetha",
        "Maa Biraja Temple",
        "Dashaswamedha Ghat",
        "- Drive to Bhubaneswar, with a stop on the way",
        "Chhatia Bata",
      ),
      day(
        "Bhubaneswar, Gopalpur, Bhubaneswar",
        "- We leave early. Gopalpur is about 170 km from Bhubaneswar.",
        "Tampara Lake",
        "Maa Tara Tarini Temple",
        "Gopalpur Sea Beach",
        "- Drive back to Bhubaneswar",
      ),
      day(
        "Bhubaneswar sightseeing",
        "Lingaraj Temple",
        "Mukteswar Temple",
        "Kedargouri Temple",
        "Odisha State Museum",
        "- Lunch break",
        "Khandagiri and Udayagiri Caves",
        "ISKCON Temple",
        "- In the evening, time for shopping and Odia food",
        "Ekamra Haat",
      ),
      day("Going home"),
    ],
  },
];

const allAbout = Object.assign({}, ...Object.values(aboutPlaces)) as Record<string, string>;

function toStep(text: string): QuoteStep {
  const [, time = null, name] = text.match(/^(\d\d:\d\d)? ?(.+)$/)!;
  if (name.startsWith("- ")) return { kind: "note", time, text: name.slice(2), about: null };
  if (!allAbout[name]) throw new Error(`${name} is not in the list of places`);
  return { kind: "place", time, text: name, about: null }; // the quote finds the newest text itself
}

// Adds the pickup, breakfast, hotel and night of each day, in a few simple words. The quote builder knows
// these words (shortWords in web/src/lib/day-plan.ts) and writes full sentences that fit the trip.
function toPlan({ arrival, departure, days, stops }: Trip, cityIds: Map<string, string>): PackagePlan {
  const nights = stops.flatMap(([city, count], stop) => Array.from({ length: count }, () => ({ city, stop })));
  if (nights.length !== days.length - 1) throw new Error("A trip needs one more day than it has nights");

  return {
    arrival,
    departure,
    stops: stops.map(([city, count]): QuoteStop => ({ cityId: city && cityIds.get(city)!, city: city ?? "Night train", nights: count })),
    days: days.map(({ title, steps: lines }, i) => {
      const description = lines.find((line) => line.startsWith("> "))?.slice(2) ?? null;
      const steps = lines.filter((line) => !line.startsWith("> "));
      const before = nights[i - 1];
      const now = nights[i];
      const step = (kind: QuoteStep["kind"], text: string): QuoteStep => ({ kind, time: null, text, about: null });
      const moves = before?.stop !== now?.stop;
      const checkin = now?.city && moves ? [step("checkin", `Check in at your hotel in ${now.city}`)] : [];

      const start: QuoteStep[] = [];
      if (!before) start.push(step("pickup", `Pickup at ${arrival}. Our team welcomes you with a welcome kit.`));
      else if (before.city === null && now?.city) start.push(step("pickup", `Pickup at the station in ${now.city}`));
      else if (before.city) {
        start.push(step("breakfast", "Breakfast at the hotel"));
        if (moves) start.push(step("checkout", now?.city ? `Check out and drive to ${now.city}` : "Check out of the hotel"));
      }

      const end: QuoteStep[] = [];
      if (!now) end.push(step("drop", `Drop at ${departure}. End of the tour.`));
      else if (now.city) end.push(step("night", `Night in ${now.city}`));
      else end.push(step("drop", "Drop at the station for the night train"), step("night", "Night on the train"));

      const middle = steps.flatMap((text) => (text === HOTEL ? checkin : [toStep(text)]));
      return { title, description, steps: [...start, ...middle, ...(steps.includes(HOTEL) ? [] : checkin), ...end] };
    }),
  };
}

async function main() {
  const counts = await db.transaction(async (tx) => {
    const cityIds = new Map<string, string>();
    const count = { cities: 0, places: 0, texts: 0, packages: 0 };

    for (const [city, list] of Object.entries(aboutPlaces)) {
      const saved = (await tx.select().from(cities)).find((row) => row.name.toLowerCase() === city.toLowerCase());
      const id = saved?.id ?? (await tx.insert(cities).values({ name: city }).returning())[0].id;
      if (!saved) count.cities++;
      cityIds.set(city, id);

      const inCity = await tx.select().from(places).where(eq(places.cityId, id));
      for (const [name, about] of Object.entries(list)) {
        const place = inCity.find((row) => row.name.toLowerCase() === name.toLowerCase());
        if (!place) {
          await tx.insert(places).values({ cityId: id, name, about });
          count.places++;
        } else if (place.about === null) {
          await tx.update(places).set({ about }).where(and(eq(places.id, place.id), isNull(places.about)));
          count.texts++;
        }
      }
    }

    for (const trip of trips) {
      const added = await tx
        .insert(packages)
        .values({ title: trip.title, plan: toPlan(trip, cityIds) })
        .onConflictDoNothing()
        .returning({ id: packages.id });
      count.packages += added.length;
    }
    return count;
  });

  console.log(`Added: ${counts.packages} packages, ${counts.cities} cities, ${counts.places} places, and a text for ${counts.texts} old places`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
