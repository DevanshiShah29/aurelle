import type { SightImage } from '../types'

/**
 * Reference photos for the bundled Uttarakhand itinerary, keyed by the scene
 * name used in DAY_SCENES (src/data/route.ts).
 *
 * Images are hotlinked from Wikimedia Commons (CC licensed, credited on the
 * card) rather than bundled, so the repository carries no photo assets.
 * Refresh with: node scripts/build-sight-images.mjs
 */
export const SIGHT_IMAGES: Record<string, SightImage[]> = {
  'Kumaon foothills': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Kathgodam_railway_station_entrance_at_dusk.jpg/500px-Kathgodam_railway_station_entrance_at_dusk.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kathgodam_railway_station_entrance_at_dusk.jpg',
      title: 'Kathgodam railway station entrance at dusk.jpg',
      credit: 'BlueSkyWalker - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/Kathgodam_Rail_station.JPG/500px-Kathgodam_Rail_station.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Kathgodam_Rail_station.JPG',
      title: 'Kathgodam Rail station.JPG',
      credit: 'Jayanta - CC BY-SA 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/88/Haldwani-Kathgodam.jpg/500px-Haldwani-Kathgodam.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Haldwani-Kathgodam.jpg',
      title: 'Haldwani-Kathgodam.jpg',
      credit: 'Raja Harjai - CC BY-SA 2.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Kathgodam_Railway_Station%2C_Uttarakhand%2C_India.jpg/500px-Kathgodam_Railway_Station%2C_Uttarakhand%2C_India.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kathgodam_Railway_Station,_Uttarakhand,_India.jpg',
      title: 'Kathgodam Railway Station, Uttarakhand, India.jpg',
      credit: 'Ravi Dwivedi - CC BY-SA 4.0',
    },
  ],
  'Almora ridge': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/1_Almora_Uttarakhand_India.jpg/500px-1_Almora_Uttarakhand_India.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:1_Almora_Uttarakhand_India.jpg',
      title: '1 Almora Uttarakhand India.jpg',
      credit: 'Travelling Slacker from Mumbai, India - CC BY 2.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/Almoda.jpg/500px-Almoda.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Almoda.jpg',
      title: 'Almoda.jpg',
      credit: 'Phadke09 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/Almora_Sunset_Skyline.jpg/500px-Almora_Sunset_Skyline.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Almora_Sunset_Skyline.jpg',
      title: 'Almora Sunset Skyline.jpg',
      credit: 'ArmouredCyborg - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/Almora%2C_Uttarakhand.jpg/500px-Almora%2C_Uttarakhand.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Almora,_Uttarakhand.jpg',
      title: 'Almora, Uttarakhand.jpg',
      credit: 'Sachinbauriyan - CC BY-SA 4.0',
    },
  ],
  'Bright End Corner': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Panorama_of_Himalayas_from_Ranikhet%2C_Uttarakhand%2C_India.jpg/500px-Panorama_of_Himalayas_from_Ranikhet%2C_Uttarakhand%2C_India.jpg',
      page: '',
      title: '',
      credit: '',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Pabhya_Village_Almora_Village_View.jpg/500px-Pabhya_Village_Almora_Village_View.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Pabhya_Village_Almora_Village_View.jpg',
      title: 'Pabhya Village Almora Village View.jpg',
      credit: 'JesusisGreat7 - CC0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d7/Almora_India.JPG/500px-Almora_India.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Almora_India.JPG',
      title: 'Almora India.JPG',
      credit: 'Thetomcruise (talk) - CC BY-SA 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/Kosi_Bazaar_in_Almora_India.jpg/500px-Kosi_Bazaar_in_Almora_India.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kosi_Bazaar_in_Almora_India.jpg',
      title: 'Kosi Bazaar in Almora India.jpg',
      credit: 'Daniel Romanson - CC0',
    },
  ],
  'Chitai Golu Devta Temple': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Entrance_of_Chitai_Golu_Devta_Temple.jpg/500px-Entrance_of_Chitai_Golu_Devta_Temple.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Entrance_of_Chitai_Golu_Devta_Temple.jpg',
      title: 'Entrance of Chitai Golu Devta Temple.jpg',
      credit: 'Kanishkapant98 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Chitai_Danagolu_devta%2CAlmora.jpg/500px-Chitai_Danagolu_devta%2CAlmora.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Chitai_Danagolu_devta,Almora.jpg',
      title: 'Chitai Danagolu devta,Almora.jpg',
      credit: 'MEGHNA BISHT - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Golu_devta_temple_IMG_2025_05_17_18_42_08.jpg/500px-Golu_devta_temple_IMG_2025_05_17_18_42_08.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Golu_devta_temple_IMG_2025_05_17_18_42_08.jpg',
      title: 'Golu devta temple IMG 2025 05 17 18 42 08.jpg',
      credit: 'Pushkar2016 - CC0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/Golu_Devta-1-.jpg/500px-Golu_Devta-1-.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Golu_Devta-1-.jpg',
      title: 'Golu Devta-1-.jpg',
      credit: 'Himanshu Bhaisora Almora - CC BY-SA 4.0',
    },
  ],
  'Jageshwar Dham': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Jageshwar_Dham_Temple%2C_Almora_56.jpg/500px-Jageshwar_Dham_Temple%2C_Almora_56.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Jageshwar_Dham_Temple,_Almora_56.jpg',
      title: 'Jageshwar Dham Temple, Almora 56.jpg',
      credit: 'FarEnd2018 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Jageshwar_Dham_Temple%2C_Almora_40.jpg/500px-Jageshwar_Dham_Temple%2C_Almora_40.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Jageshwar_Dham_Temple,_Almora_40.jpg',
      title: 'Jageshwar Dham Temple, Almora 40.jpg',
      credit: 'FarEnd2018 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Jageshwar_Dham_Temple%2C_Almora_06.jpg/500px-Jageshwar_Dham_Temple%2C_Almora_06.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Jageshwar_Dham_Temple,_Almora_06.jpg',
      title: 'Jageshwar Dham Temple, Almora 06.jpg',
      credit: 'FarEnd2018 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d1/Jageshwar_Dham_Temple%2C_Almora_41.jpg/500px-Jageshwar_Dham_Temple%2C_Almora_41.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Jageshwar_Dham_Temple,_Almora_41.jpg',
      title: 'Jageshwar Dham Temple, Almora 41.jpg',
      credit: 'FarEnd2018 - CC BY-SA 4.0',
    },
  ],
  'Kausani & Nanda Devi view': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Sunset_at_Kausani.JPG/500px-Sunset_at_Kausani.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Sunset_at_Kausani.JPG',
      title: 'Sunset at Kausani.JPG',
      credit: 'Anshumandatta at English Wikipedia - CC BY 2.5',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Sunrise_from_Kausani%2C_Almora%2C_Uttarakhand%2C_India.jpg/500px-Sunrise_from_Kausani%2C_Almora%2C_Uttarakhand%2C_India.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Sunrise_from_Kausani,_Almora,_Uttarakhand,_India.jpg',
      title: 'Sunrise from Kausani, Almora, Uttarakhand, India.jpg',
      credit: 'Abhijit Kar Gupta from Kolkata, India - CC BY 2.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Kausani_-_%28Switzerland_of_India%29.jpg/500px-Kausani_-_%28Switzerland_of_India%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kausani_-_(Switzerland_of_India).jpg',
      title: 'Kausani - (Switzerland of India).jpg',
      credit: 'Nomratasaha - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Sunrise_from_Kausani_I_%2814369086806%29.jpg/500px-Sunrise_from_Kausani_I_%2814369086806%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Sunrise_from_Kausani_I_(14369086806).jpg',
      title: 'Sunrise from Kausani I (14369086806).jpg',
      credit: 'Abhijit Kar Gupta from Kolkata, India - CC BY 2.0',
    },
  ],
  'Bhimtal Lake & island': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/Panoramic_view_of_Bhimtal_lake_from_Aquarium_Island_Cafe_by_The_Lake_Hill.jpg/500px-Panoramic_view_of_Bhimtal_lake_from_Aquarium_Island_Cafe_by_The_Lake_Hill.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Panoramic_view_of_Bhimtal_lake_from_Aquarium_Island_Cafe_by_The_Lake_Hill.jpg',
      title: 'Panoramic view of Bhimtal lake from Aquarium Island Cafe by The Lake Hill.jpg',
      credit: 'Subhrajyoti07 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/View_of_the_hill_across_the_Bhimtal_lake.jpg/500px-View_of_the_hill_across_the_Bhimtal_lake.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:View_of_the_hill_across_the_Bhimtal_lake.jpg',
      title: 'View of the hill across the Bhimtal lake.jpg',
      credit: 'Subhrajyoti07 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Scene_of_bhimtal_lake_situated_in_Nainital.jpg/500px-Scene_of_bhimtal_lake_situated_in_Nainital.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Scene_of_bhimtal_lake_situated_in_Nainital.jpg',
      title: 'Scene of bhimtal lake situated in Nainital.jpg',
      credit: 'Satyam Mishra - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/Bhimtal_lake_during_winter.jpg/500px-Bhimtal_lake_during_winter.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Bhimtal_lake_during_winter.jpg',
      title: 'Bhimtal lake during winter.jpg',
      credit: 'Inder S Kharayat - CC BY-SA 3.0',
    },
  ],
  'Sattal': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/Sattal_lake.jpg/500px-Sattal_lake.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Sattal_lake.jpg',
      title: 'Sattal lake.jpg',
      credit: 'raj - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b0/SatTal.jpg/500px-SatTal.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:SatTal.jpg',
      title: 'SatTal.jpg',
      credit: 'Vipinvasudeva - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Birdlife_at_sattal_lake.jpg/500px-Birdlife_at_sattal_lake.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Birdlife_at_sattal_lake.jpg',
      title: 'Birdlife at sattal lake.jpg',
      credit: 'Wikinivii - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Sattal_P_20170408_094601.jpg/500px-Sattal_P_20170408_094601.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Sattal_P_20170408_094601.jpg',
      title: 'Sattal P 20170408 094601.jpg',
      credit: 'Sumita Roy Dutta - CC BY-SA 4.0',
    },
  ],
  'Naukuchiatal': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Naukuchiatal_Lake.jpg/500px-Naukuchiatal_Lake.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Naukuchiatal_Lake.jpg',
      title: 'Naukuchiatal Lake.jpg',
      credit: 'Alphahansraj - CC BY 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/Kayaking_in_Naukuchiatal_Lake.jpg/500px-Kayaking_in_Naukuchiatal_Lake.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kayaking_in_Naukuchiatal_Lake.jpg',
      title: 'Kayaking in Naukuchiatal Lake.jpg',
      credit: 'Shadabferoz - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Naukuchiatal%2CUttarakhand.jpg/500px-Naukuchiatal%2CUttarakhand.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Naukuchiatal,Uttarakhand.jpg',
      title: 'Naukuchiatal,Uttarakhand.jpg',
      credit: 'SHUVADIP - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Naukuchiatal-Shikara.JPG/500px-Naukuchiatal-Shikara.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Naukuchiatal-Shikara.JPG',
      title: 'Naukuchiatal-Shikara.JPG',
      credit: 'Manoj Khurana - CC BY-SA 3.0',
    },
  ],
  'Corbett Falls': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Corbett_Falls_%2820266461970%29.jpg/500px-Corbett_Falls_%2820266461970%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Corbett_Falls_(20266461970).jpg',
      title: 'Corbett Falls (20266461970).jpg',
      credit: 'Srikaanth Sekar from Chennai, India - CC BY-SA 2.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Corbett_Falls%2C_Uttarakhand_2.jpg/500px-Corbett_Falls%2C_Uttarakhand_2.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Corbett_Falls,_Uttarakhand_2.jpg',
      title: 'Corbett Falls, Uttarakhand 2.jpg',
      credit: 'SHUVADIP - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Corbett_Falls%2C_Uttarakhand_1.jpg/500px-Corbett_Falls%2C_Uttarakhand_1.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Corbett_Falls,_Uttarakhand_1.jpg',
      title: 'Corbett Falls, Uttarakhand 1.jpg',
      credit: 'SHUVADIP - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Beautiful_Corbett_Falls_01.jpg/500px-Beautiful_Corbett_Falls_01.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Beautiful_Corbett_Falls_01.jpg',
      title: 'Beautiful Corbett Falls 01.jpg',
      credit: 'Ana 182 - CC BY-SA 4.0',
    },
  ],
  'Garjiya Devi Temple': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/Garjiya_devi_temple.jpeg/500px-Garjiya_devi_temple.jpeg',
      page: 'https://commons.wikimedia.org/wiki/File:Garjiya_devi_temple.jpeg',
      title: 'Garjiya devi temple.jpeg',
      credit: 'Unknown - Public domain',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Garjiya_Devi_Temple_Ramnagar.jpg/500px-Garjiya_Devi_Temple_Ramnagar.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Garjiya_Devi_Temple_Ramnagar.jpg',
      title: 'Garjiya Devi Temple Ramnagar.jpg',
      credit: 'Anni in - CC BY-SA 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/Garjiya_devi.jpeg/500px-Garjiya_devi.jpeg',
      page: 'https://commons.wikimedia.org/wiki/File:Garjiya_devi.jpeg',
      title: 'Garjiya devi.jpeg',
      credit: 'Unknown - Public domain',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Garjiya_Temple.jpg/500px-Garjiya_Temple.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Garjiya_Temple.jpg',
      title: 'Garjiya Temple.jpg',
      credit: 'Purukhanna0027 - CC BY-SA 4.0',
    },
  ],
  'Corbett Museum': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/Corbett_House_at_Kaladhungi.png/500px-Corbett_House_at_Kaladhungi.png',
      page: 'https://commons.wikimedia.org/wiki/File:Corbett_House_at_Kaladhungi.png',
      title: 'Corbett House at Kaladhungi.png',
      credit: 'Harshoo19741 - CC BY-SA 4.0',
    },
  ],
  'Jungle safari (optional)': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e2/The_jungle_safari_in_Jhirna_Zone%2C_Jim_Corbett_National_Park.jpg/500px-The_jungle_safari_in_Jhirna_Zone%2C_Jim_Corbett_National_Park.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:The_jungle_safari_in_Jhirna_Zone,_Jim_Corbett_National_Park.jpg',
      title: 'The jungle safari in Jhirna Zone, Jim Corbett National Park.jpg',
      credit: 'Dushyant Kaushik - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Jim_Corbett_Park.jpg/500px-Jim_Corbett_Park.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Jim_Corbett_Park.jpg',
      title: 'Jim Corbett Park.jpg',
      credit: 'Swati Saxena - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/Jim_Corebtt_National_Park_India.jpg/500px-Jim_Corebtt_National_Park_India.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Jim_Corebtt_National_Park_India.jpg',
      title: 'Jim Corebtt National Park India.jpg',
      credit: 'Corbettparkindia - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/Forests_of_jim_corbett_national_park.jpeg/500px-Forests_of_jim_corbett_national_park.jpeg',
      page: 'https://commons.wikimedia.org/wiki/File:Forests_of_jim_corbett_national_park.jpeg',
      title: 'Forests of jim corbett national park.jpeg',
      credit: 'Unknown - Public domain',
    },
  ],
  'Triveni Ghat': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/39/Ganga_Arti_At_Triveni_Ghat_In_Rishikesh.jpg/500px-Ganga_Arti_At_Triveni_Ghat_In_Rishikesh.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Ganga_Arti_At_Triveni_Ghat_In_Rishikesh.jpg',
      title: 'Ganga Arti At Triveni Ghat In Rishikesh.jpg',
      credit: 'Bhuvi Uniyal - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Triveni_Ghat%2C_Rishikesh.jpg/500px-Triveni_Ghat%2C_Rishikesh.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Triveni_Ghat,_Rishikesh.jpg',
      title: 'Triveni Ghat, Rishikesh.jpg',
      credit: 'Puranastudy - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/Triveni_Ghat_Rishikesh_02.jpg/500px-Triveni_Ghat_Rishikesh_02.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Triveni_Ghat_Rishikesh_02.jpg',
      title: 'Triveni Ghat Rishikesh 02.jpg',
      credit: 'ArmouredCyborg - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Triveni_Ghat_Rishikesh_05.jpg/500px-Triveni_Ghat_Rishikesh_05.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Triveni_Ghat_Rishikesh_05.jpg',
      title: 'Triveni Ghat Rishikesh 05.jpg',
      credit: 'ArmouredCyborg - CC BY-SA 4.0',
    },
  ],
  'Parmarth Niketan': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/Front_entrance_of_the_Parmarth_Niketan%2C_in_Rishikesh%2C_Uttarakhand.jpg/500px-Front_entrance_of_the_Parmarth_Niketan%2C_in_Rishikesh%2C_Uttarakhand.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Front_entrance_of_the_Parmarth_Niketan,_in_Rishikesh,_Uttarakhand.jpg',
      title: 'Front entrance of the Parmarth Niketan, in Rishikesh, Uttarakhand.jpg',
      credit: 'Billjones94 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Ratha_of_Arjuna_and_Krishna_at_the_Parmarth_Niketan%2C_in_Rishikesh%2C_Uttarakhand.jpg/500px-Ratha_of_Arjuna_and_Krishna_at_the_Parmarth_Niketan%2C_in_Rishikesh%2C_Uttarakhand.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Ratha_of_Arjuna_and_Krishna_at_the_Parmarth_Niketan,_in_Rishikesh,_Uttarakhand.jpg',
      title: 'Ratha of Arjuna and Krishna at the Parmarth Niketan, in Rishikesh, Uttarakhand.jpg',
      credit: 'Billjones94 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/River_ghat_%28of_River_Ganges%29_at_the_Parmarth_Niketan%2C_in_Rishikesh%2C_Uttarakhand.jpg/500px-River_ghat_%28of_River_Ganges%29_at_the_Parmarth_Niketan%2C_in_Rishikesh%2C_Uttarakhand.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:River_ghat_(of_River_Ganges)_at_the_Parmarth_Niketan,_in_Rishikesh,_Uttarakhand.jpg',
      title: 'River ghat (of River Ganges) at the Parmarth Niketan, in Rishikesh, Uttarakhand.jpg',
      credit: 'Billjones94 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Statue_of_lord_Shiva_at_the_Parmarth_Niketan%2C_in_Rishikesh%2C_Uttarakhand%2C_India.jpg/500px-Statue_of_lord_Shiva_at_the_Parmarth_Niketan%2C_in_Rishikesh%2C_Uttarakhand%2C_India.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Statue_of_lord_Shiva_at_the_Parmarth_Niketan,_in_Rishikesh,_Uttarakhand,_India.jpg',
      title: 'Statue of lord Shiva at the Parmarth Niketan, in Rishikesh, Uttarakhand, India.jpg',
      credit: 'Billjones94 - CC BY-SA 4.0',
    },
  ],
  'Ganga Aarti': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/GANGA_AARTI%2C_Rishikesh%2CINDIA%2C2024.jpg/500px-GANGA_AARTI%2C_Rishikesh%2CINDIA%2C2024.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:GANGA_AARTI,_Rishikesh,INDIA,2024.jpg',
      title: 'GANGA AARTI, Rishikesh,INDIA,2024.jpg',
      credit: 'NITINRAJ0202 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/Ken_Wieland_Ganga_Aarti_in_Rishikesh_%282%29.jpg/500px-Ken_Wieland_Ganga_Aarti_in_Rishikesh_%282%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Ken_Wieland_Ganga_Aarti_in_Rishikesh_(2).jpg',
      title: 'Ken Wieland Ganga Aarti in Rishikesh (2).jpg',
      credit: 'Ken Wieland - CC BY-SA 2.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Ganga_Aarti_ceremony_with_rows_of_lamps_and_devotees_in_Rishikesh%2C_India.jpg/500px-Ganga_Aarti_ceremony_with_rows_of_lamps_and_devotees_in_Rishikesh%2C_India.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Ganga_Aarti_ceremony_with_rows_of_lamps_and_devotees_in_Rishikesh,_India.jpg',
      title: 'Ganga Aarti ceremony with rows of lamps and devotees in Rishikesh, India.jpg',
      credit: 'The open draft - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Ganga_Aarti_2025.jpg/500px-Ganga_Aarti_2025.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Ganga_Aarti_2025.jpg',
      title: 'Ganga Aarti 2025.jpg',
      credit: 'Aditi Singh 7 - CC BY-SA 4.0',
    },
  ],
  'Lakshman Jhula': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/Laxman_Jhula%2C_Rishikesh%2C_Uttarkhand%2C_India.jpg/500px-Laxman_Jhula%2C_Rishikesh%2C_Uttarkhand%2C_India.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Laxman_Jhula,_Rishikesh,_Uttarkhand,_India.jpg',
      title: 'Laxman Jhula, Rishikesh, Uttarkhand, India.jpg',
      credit: 'Deepanshu Mittall - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/Ganga_ghats%2C_Laxman_jhula%2C_Rishikesh_3.jpg/500px-Ganga_ghats%2C_Laxman_jhula%2C_Rishikesh_3.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Ganga_ghats,_Laxman_jhula,_Rishikesh_3.jpg',
      title: 'Ganga ghats, Laxman jhula, Rishikesh 3.jpg',
      credit: 'आशीष_भटनागर - CC BY-SA 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/Laxman_Jhula%2C_Rishikesh%2C_Uttaranchal.jpg/500px-Laxman_Jhula%2C_Rishikesh%2C_Uttaranchal.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Laxman_Jhula,_Rishikesh,_Uttaranchal.jpg',
      title: 'Laxman Jhula, Rishikesh, Uttaranchal.jpg',
      credit: 'Nilesh Keshri - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Ganga_ghats%2C_Laxman_jhula%2C_Rishikesh_2.jpg/500px-Ganga_ghats%2C_Laxman_jhula%2C_Rishikesh_2.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Ganga_ghats,_Laxman_jhula,_Rishikesh_2.jpg',
      title: 'Ganga ghats, Laxman jhula, Rishikesh 2.jpg',
      credit: 'आशीष_भटनागर - CC BY-SA 3.0',
    },
  ],
  'Ram Jhula': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/Ghats_on_the_Ganges_and_Ram_Jhula_bridge_at_Muni_ki_Reti%2C_Rishikesh.jpg/500px-Ghats_on_the_Ganges_and_Ram_Jhula_bridge_at_Muni_ki_Reti%2C_Rishikesh.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Ghats_on_the_Ganges_and_Ram_Jhula_bridge_at_Muni_ki_Reti,_Rishikesh.jpg',
      title: 'Ghats on the Ganges and Ram Jhula bridge at Muni ki Reti, Rishikesh.jpg',
      credit: 'Ajay Tallam from Milpitas, USA - CC BY-SA 2.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Ram_Jhula_In_Evening.jpg/500px-Ram_Jhula_In_Evening.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Ram_Jhula_In_Evening.jpg',
      title: 'Ram Jhula In Evening.jpg',
      credit: 'Bhuvi Uniyal - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Ram_Jhula_Night_View.jpg/500px-Ram_Jhula_Night_View.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Ram_Jhula_Night_View.jpg',
      title: 'Ram Jhula Night View.jpg',
      credit: 'Bhuvi Uniyal - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Ram_Jhula_Bridge_Night_View.jpg/500px-Ram_Jhula_Bridge_Night_View.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Ram_Jhula_Bridge_Night_View.jpg',
      title: 'Ram Jhula Bridge Night View.jpg',
      credit: 'Bhuvi Uniyal - CC BY-SA 4.0',
    },
  ],
  'Beatles Ashram': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/I_am_the_Eggman%2C_Beatles_Ashram%2C_Rishikesh%2C_India.jpg/500px-I_am_the_Eggman%2C_Beatles_Ashram%2C_Rishikesh%2C_India.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:I_am_the_Eggman,_Beatles_Ashram,_Rishikesh,_India.jpg',
      title: 'I am the Eggman, Beatles Ashram, Rishikesh, India.jpg',
      credit: 'Chris Dyer Peru - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/96/Beatles_Ashram_03.jpg/500px-Beatles_Ashram_03.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Beatles_Ashram_03.jpg',
      title: 'Beatles Ashram 03.jpg',
      credit: 'Athulvis - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Beatles_Ashram_02.jpg/500px-Beatles_Ashram_02.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Beatles_Ashram_02.jpg',
      title: 'Beatles Ashram 02.jpg',
      credit: 'Athulvis - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Beatles_Ashram_01.jpg/500px-Beatles_Ashram_01.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Beatles_Ashram_01.jpg',
      title: 'Beatles Ashram 01.jpg',
      credit: 'Athulvis - CC BY-SA 4.0',
    },
  ],
  'Neem Karoli Baba Ashram': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/Sri_Neem_Karoli_Baba_Mandir_143411.jpg/500px-Sri_Neem_Karoli_Baba_Mandir_143411.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Sri_Neem_Karoli_Baba_Mandir_143411.jpg',
      title: 'Sri Neem Karoli Baba Mandir 143411.jpg',
      credit: 'Trop86 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/2017-12-25-18-26-41-631_Neem_karoli_baba_ji_ka_ashram_2.jpg/500px-2017-12-25-18-26-41-631_Neem_karoli_baba_ji_ka_ashram_2.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:2017-12-25-18-26-41-631_Neem_karoli_baba_ji_ka_ashram_2.jpg',
      title: '2017-12-25-18-26-41-631 Neem karoli baba ji ka ashram 2.jpg',
      credit: 'Gagal Sharma - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/Kainchi_Dhaam_Neem_Karoli_Temple.jpg/500px-Kainchi_Dhaam_Neem_Karoli_Temple.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kainchi_Dhaam_Neem_Karoli_Temple.jpg',
      title: 'Kainchi Dhaam Neem Karoli Temple.jpg',
      credit: 'Nickk Bisht - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/Neeb_karoli_baba_IMG_2025_05_17_15_16_25.jpg/500px-Neeb_karoli_baba_IMG_2025_05_17_15_16_25.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Neeb_karoli_baba_IMG_2025_05_17_15_16_25.jpg',
      title: 'Neeb karoli baba IMG 2025 05 17 15 16 25.jpg',
      credit: 'Pushkar2016 - CC0',
    },
  ],
  'Handicraft markets': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Rishikesh_views_-_during_LGFC_-_VOF_2019_%289%29.jpg/500px-Rishikesh_views_-_during_LGFC_-_VOF_2019_%289%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Rishikesh_views_-_during_LGFC_-_VOF_2019_(9).jpg',
      title: 'Rishikesh views - during LGFC - VOF 2019 (9).jpg',
      credit: 'Vinayaraj - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Rishikesh_views_-_during_LGFC_-_VOF_2019_%2825%29.jpg/500px-Rishikesh_views_-_during_LGFC_-_VOF_2019_%2825%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Rishikesh_views_-_during_LGFC_-_VOF_2019_(25).jpg',
      title: 'Rishikesh views - during LGFC - VOF 2019 (25).jpg',
      credit: 'Vinayaraj - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/Rishikesh_views_-_during_LGFC_-_VOF_2019_%2827%29.jpg/500px-Rishikesh_views_-_during_LGFC_-_VOF_2019_%2827%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Rishikesh_views_-_during_LGFC_-_VOF_2019_(27).jpg',
      title: 'Rishikesh views - during LGFC - VOF 2019 (27).jpg',
      credit: 'Vinayaraj - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Rishikesh_views_-_during_LGFC_-_VOF_2019_%285%29.jpg/500px-Rishikesh_views_-_during_LGFC_-_VOF_2019_%285%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Rishikesh_views_-_during_LGFC_-_VOF_2019_(5).jpg',
      title: 'Rishikesh views - during LGFC - VOF 2019 (5).jpg',
      credit: 'Vinayaraj - CC BY-SA 4.0',
    },
  ],
  'Sahastradhara': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Sahastradhara_Temple_and_waterfall.png/500px-Sahastradhara_Temple_and_waterfall.png',
      page: 'https://commons.wikimedia.org/wiki/File:Sahastradhara_Temple_and_waterfall.png',
      title: 'Sahastradhara Temple and waterfall.png',
      credit: 'Maywe46 - CC0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/Sahastradhara_DMC.jpg/500px-Sahastradhara_DMC.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Sahastradhara_DMC.jpg',
      title: 'Sahastradhara DMC.jpg',
      credit: 'The anuu - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/DRIKUNG_KAGYU_BUDDHIST_TEMPLE_NEAR_SAHASTRADHARA%2C_DEHRADUN_%2CUTTARAKHAND.jpg/500px-DRIKUNG_KAGYU_BUDDHIST_TEMPLE_NEAR_SAHASTRADHARA%2C_DEHRADUN_%2CUTTARAKHAND.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:DRIKUNG_KAGYU_BUDDHIST_TEMPLE_NEAR_SAHASTRADHARA,_DEHRADUN_,UTTARAKHAND.jpg',
      title: 'DRIKUNG KAGYU BUDDHIST TEMPLE NEAR SAHASTRADHARA, DEHRADUN ,UTTARAKHAND.jpg',
      credit: 'Azhar23mak - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b8/Akhil_gupta_akhil9tiet_entry_Sahastradhara.png/500px-Akhil_gupta_akhil9tiet_entry_Sahastradhara.png',
      page: 'https://commons.wikimedia.org/wiki/File:Akhil_gupta_akhil9tiet_entry_Sahastradhara.png',
      title: 'Akhil gupta akhil9tiet entry Sahastradhara.png',
      credit: 'Akhil9tiet - CC BY-SA 4.0',
    },
  ],
  'Robber\'s Cave': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Section_of_Robber_Cave_Dehradun_Uttarakhand_India.jpg/500px-Section_of_Robber_Cave_Dehradun_Uttarakhand_India.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Section_of_Robber_Cave_Dehradun_Uttarakhand_India.jpg',
      title: 'Section of Robber Cave Dehradun Uttarakhand India.jpg',
      credit: 'Daniel Romanson - CC0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Amazing_view_of_Robber_Cave_Dehradun_Uttarakhand_India.jpg/500px-Amazing_view_of_Robber_Cave_Dehradun_Uttarakhand_India.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Amazing_view_of_Robber_Cave_Dehradun_Uttarakhand_India.jpg',
      title: 'Amazing view of Robber Cave Dehradun Uttarakhand India.jpg',
      credit: 'Daniel Romanson - CC0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/Robber%27s_Cave_Dehradun.jpg/500px-Robber%27s_Cave_Dehradun.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Robber%27s_Cave_Dehradun.jpg',
      title: 'Robber\'s Cave Dehradun.jpg',
      credit: 'Nandanautiyal - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Robber%27s_cave_or_Gucchu_pani%2C_Dehradun.jpg/500px-Robber%27s_cave_or_Gucchu_pani%2C_Dehradun.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Robber%27s_cave_or_Gucchu_pani,_Dehradun.jpg',
      title: 'Robber\'s cave or Gucchu pani, Dehradun.jpg',
      credit: 'Erebus oneiros - CC0',
    },
  ],
  'Mall Road': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/Mall_Road%2C_Mussoorie_03.JPG/500px-Mall_Road%2C_Mussoorie_03.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Mall_Road,_Mussoorie_03.JPG',
      title: 'Mall Road, Mussoorie 03.JPG',
      credit: 'Harshanh - CC BY-SA 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Mussoorie_view_from_Mall_road_09.JPG/500px-Mussoorie_view_from_Mall_road_09.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Mussoorie_view_from_Mall_road_09.JPG',
      title: 'Mussoorie view from Mall road 09.JPG',
      credit: 'Harshanh - CC BY-SA 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Mussoorie_view_from_Mall_road_08.JPG/500px-Mussoorie_view_from_Mall_road_08.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Mussoorie_view_from_Mall_road_08.JPG',
      title: 'Mussoorie view from Mall road 08.JPG',
      credit: 'Harshanh - CC BY-SA 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Horses_at_Mall_Road%2C_Mussoorie_06.JPG/500px-Horses_at_Mall_Road%2C_Mussoorie_06.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Horses_at_Mall_Road,_Mussoorie_06.JPG',
      title: 'Horses at Mall Road, Mussoorie 06.JPG',
      credit: 'Harshanh - CC BY-SA 3.0',
    },
  ],
  'Kulri Bazaar': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/LANDOUR_BAZAAR%2C_MUSSOORIE.jpg/500px-LANDOUR_BAZAAR%2C_MUSSOORIE.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:LANDOUR_BAZAAR,_MUSSOORIE.jpg',
      title: 'LANDOUR BAZAAR, MUSSOORIE.jpg',
      credit: 'Kinsley Bros. - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Kulri-bazaar_0.jpg/500px-Kulri-bazaar_0.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kulri-bazaar_0.jpg',
      title: 'Kulri-bazaar 0.jpg',
      credit: 'Clifton & Co. - CC BY 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Mussoorie_Bazaar_from_Landour_%285275310799%29.jpg/500px-Mussoorie_Bazaar_from_Landour_%285275310799%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Mussoorie_Bazaar_from_Landour_(5275310799).jpg',
      title: 'Mussoorie Bazaar from Landour (5275310799).jpg',
      credit: 'Paul Hamilton - CC BY-SA 2.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Mussoorie_from_Sisters_Bazaar_%285284539228%29.jpg/500px-Mussoorie_from_Sisters_Bazaar_%285284539228%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Mussoorie_from_Sisters_Bazaar_(5284539228).jpg',
      title: 'Mussoorie from Sisters Bazaar (5284539228).jpg',
      credit: 'Paul Hamilton - CC BY-SA 2.0',
    },
  ],
  'Kempty Falls': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Kempty_Falls_Mussoorie_2.jpg/500px-Kempty_Falls_Mussoorie_2.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kempty_Falls_Mussoorie_2.jpg',
      title: 'Kempty Falls Mussoorie 2.jpg',
      credit: 'Inder S Kharayat - CC BY-SA 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/Kempty_Falls%2C_Mussoorie_Postcard.jpg/500px-Kempty_Falls%2C_Mussoorie_Postcard.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kempty_Falls,_Mussoorie_Postcard.jpg',
      title: 'Kempty Falls, Mussoorie Postcard.jpg',
      credit: 'Kinsley Bros - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/Kempty_Falls_at_Lakhwad%2C_Uttarakhand_01.jpg/500px-Kempty_Falls_at_Lakhwad%2C_Uttarakhand_01.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kempty_Falls_at_Lakhwad,_Uttarakhand_01.jpg',
      title: 'Kempty Falls at Lakhwad, Uttarakhand 01.jpg',
      credit: 'Pinakpani - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Kempty_Falls_at_Lakhwad%2C_Uttarakhand_03.jpg/500px-Kempty_Falls_at_Lakhwad%2C_Uttarakhand_03.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kempty_Falls_at_Lakhwad,_Uttarakhand_03.jpg',
      title: 'Kempty Falls at Lakhwad, Uttarakhand 03.jpg',
      credit: 'Pinakpani - CC BY-SA 4.0',
    },
  ],
  'Gun Hill': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Gun_hill%2C_Mussoorie_09.JPG/500px-Gun_hill%2C_Mussoorie_09.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Gun_hill,_Mussoorie_09.JPG',
      title: 'Gun hill, Mussoorie 09.JPG',
      credit: 'Harshanh - CC BY-SA 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Gun_hill%2C_Mussoorie_08.JPG/500px-Gun_hill%2C_Mussoorie_08.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Gun_hill,_Mussoorie_08.JPG',
      title: 'Gun hill, Mussoorie 08.JPG',
      credit: 'Harshanh - CC BY-SA 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/Gun_hill%2C_Mussoorie_03.JPG/500px-Gun_hill%2C_Mussoorie_03.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Gun_hill,_Mussoorie_03.JPG',
      title: 'Gun hill, Mussoorie 03.JPG',
      credit: 'Harshanh - CC BY-SA 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Gun_hill%2C_Mussoorie_01.JPG/500px-Gun_hill%2C_Mussoorie_01.JPG',
      page: 'https://commons.wikimedia.org/wiki/File:Gun_hill,_Mussoorie_01.JPG',
      title: 'Gun hill, Mussoorie 01.JPG',
      credit: 'Harshanh - CC BY-SA 3.0',
    },
  ],
  'Company Garden': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Company_garden_Mussoorie_waterfall.jpg/500px-Company_garden_Mussoorie_waterfall.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Company_garden_Mussoorie_waterfall.jpg',
      title: 'Company garden Mussoorie waterfall.jpg',
      credit: 'Navneet Sharma - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Company_Garden%2C_Mussoorie_%2C_Uttrakhand.jpg/500px-Company_Garden%2C_Mussoorie_%2C_Uttrakhand.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Company_Garden,_Mussoorie_,_Uttrakhand.jpg',
      title: 'Company Garden, Mussoorie , Uttrakhand.jpg',
      credit: 'Nargiskhn4 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Flower_nursery_at_Company_Garden_in_Mussoorie_33.jpg/500px-Flower_nursery_at_Company_Garden_in_Mussoorie_33.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Flower_nursery_at_Company_Garden_in_Mussoorie_33.jpg',
      title: 'Flower nursery at Company Garden in Mussoorie 33.jpg',
      credit: 'Pinakpani - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Flower_nursery_at_Company_Garden_in_Mussoorie_10.jpg/500px-Flower_nursery_at_Company_Garden_in_Mussoorie_10.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Flower_nursery_at_Company_Garden_in_Mussoorie_10.jpg',
      title: 'Flower nursery at Company Garden in Mussoorie 10.jpg',
      credit: 'Pinakpani - CC BY-SA 4.0',
    },
  ],
  'Lal Tibba': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Lal_Tibba_and_Childers_.jpg/500px-Lal_Tibba_and_Childers_.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Lal_Tibba_and_Childers_.jpg',
      title: 'Lal Tibba and Childers .jpg',
      credit: 'Robertyadav44 - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Lal_Tibba_-_panoramio.jpg/500px-Lal_Tibba_-_panoramio.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Lal_Tibba_-_panoramio.jpg',
      title: 'Lal Tibba - panoramio.jpg',
      credit: 'Abhay Gobade - CC BY 3.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cb/Lal_Tibba_forests.jpg/500px-Lal_Tibba_forests.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Lal_Tibba_forests.jpg',
      title: 'Lal Tibba forests.jpg',
      credit: 'Totopoto - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2c/Lal_Tibba_%285281203549%29.jpg/500px-Lal_Tibba_%285281203549%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Lal_Tibba_(5281203549).jpg',
      title: 'Lal Tibba (5281203549).jpg',
      credit: 'Paul Hamilton - CC BY-SA 2.0',
    },
  ],
  'Landour': [
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Kellogg_Memorial_Church_in_Landour%2C_Mussoorie.jpg/500px-Kellogg_Memorial_Church_in_Landour%2C_Mussoorie.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Kellogg_Memorial_Church_in_Landour,_Mussoorie.jpg',
      title: 'Kellogg Memorial Church in Landour, Mussoorie.jpg',
      credit: 'Mark Windsor - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/MUSSOORIE_FROM_LANDOUR.jpg/500px-MUSSOORIE_FROM_LANDOUR.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:MUSSOORIE_FROM_LANDOUR.jpg',
      title: 'MUSSOORIE FROM LANDOUR.jpg',
      credit: 'Kinsley Bros. - CC BY-SA 4.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Woodstock_school%2C_Landour_Cantonment%2C_Mussoorie%2C_Uttarakhand_India_2010.jpg/500px-Woodstock_school%2C_Landour_Cantonment%2C_Mussoorie%2C_Uttarakhand_India_2010.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Woodstock_school,_Landour_Cantonment,_Mussoorie,_Uttarakhand_India_2010.jpg',
      title: 'Woodstock school, Landour Cantonment, Mussoorie, Uttarakhand India 2010.jpg',
      credit: 'Paul Hamilton - CC BY-SA 2.0',
    },
    {
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Snow_in_Mussoorie_%2814808257956%29.jpg/500px-Snow_in_Mussoorie_%2814808257956%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Snow_in_Mussoorie_(14808257956).jpg',
      title: 'Snow in Mussoorie (14808257956).jpg',
      credit: 'Paul Hamilton - CC BY-SA 2.0',
    },
  ],
}

export function sightImagesFor(sceneName: string): SightImage[] {
  return SIGHT_IMAGES[sceneName] ?? []
}
