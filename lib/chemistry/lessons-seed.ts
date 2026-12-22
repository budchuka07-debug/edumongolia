import type { ChemLesson } from "./types";

function lesson(
  slug: string,
  titleMn: string,
  titleEn: string,
  paragraphs: Array<[string, string]>,
): ChemLesson {
  return {
    id: `lesson-${slug}`,
    courseId: "course-grade6-chemistry",
    topicId: `topic-${slug}`,
    slug,
    title: { mn: titleMn, en: titleEn },
    body: paragraphs.map(([mn, en]) => ({ mn, en })),
    published: true,
    access: "free",
    createdBy: null,
  };
}

export const seedLessons: ChemLesson[] = [
  lesson("materials-properties", "Материалын шинж чанар", "Properties of materials", [
    [
      "Энэ хичээл EduMongolia-ийн 6-р ангийн химийн ажлын бүтэц. Cambridge-ийн албан ёсны syllabus биш.",
      "This lesson is part of the EduMongolia Grade 6 chemistry working structure. It is not an official Cambridge syllabus.",
    ],
    [
      "Шинж чанар гэдэг нь ажиглаж, хэмжиж болох шинж. Өнгө, хатуулаг, melting point, boiling point нь шинж чанар.",
      "A property is a characteristic we can observe or measure. Colour, hardness, melting point and boiling point are properties.",
    ],
    [
      "Бодис төлөвөө өөрчлөх температур нь тухайн бодисын шинж. Мөс 0 °C-д хайлна. Ус ердийн даралтад 100 °C-д буцална.",
      "The temperature at which a substance changes state is a property of that substance. Ice melts at 0 °C. Water boils at 100 °C at standard pressure.",
    ],
    [
      "Electrical conductivity, thermal conductivity нь мөн шинж чанар. Зэс цахилгаан дамжуулна. Хуванцар дамжуулахгүй. Металл халбага шөлөнд хална. Модон халбага сэрүүн үлдэнэ.",
      "Electrical conductivity and thermal conductivity are also properties. Copper conducts electricity. Plastic does not. A metal spoon becomes hot in soup. A wooden spoon stays cooler.",
    ],
    [
      "Материалыг хэрэглээнд нь шинж чанараар нь сонгоно. Энэ хичээлийн дараа дасгал хий, дараа нь сэдвийн шалгалт өг.",
      "We choose a material for a use by looking at its properties. After this lesson, try the practice questions, then the topic test.",
    ],
  ]),
  lesson("solids-liquids-gases", "Хатуу, шингэн, хий", "Solids, liquids and gases", [
    [
      "Энэ хичээл ажлын бүтэц. Албан ёсны Cambridge хичээл биш.",
      "This lesson is a working classroom page. It is not an official Cambridge lesson.",
    ],
    [
      "Хатуу бодис өөрийн хэлбэрээ хадгална. Шингэн савны хэлбэрийг авна, гэхдээ эзэлхүүнээ хадгална. Хий байгаа орон зайгаа дүүргэнэ.",
      "A solid keeps its own shape. A liquid takes the shape of the container, but it keeps its volume. A gas fills the space it is in.",
    ],
    [
      "Хий үл үзэгдэх ч массгүй гэсэн үг биш. Агаар бол хийн холимог. Хийтэй бөмбөлөг, хийг нь гаргасан бөмбөлөгөөс хүнд, хэрэв нягт хэмжвэл.",
      "Gases have properties, including mass. Air is a mixture of gases. A balloon with air is heavier than the same balloon when the air is let out, if we measure carefully.",
    ],
    [
      "Particle model гурван төлөвийг төсөөлөхөд тусална. Хатууд бөөмс ойр, тогтмол байрлалтай. Шингэнд ойр боловч гулсаж хөдөлнө. Хийд хол, чөлөөтэй хөдөлнө.",
      "The particle model helps us picture the three states. In a solid, particles are close and held in a pattern. In a liquid, particles are close but can move past each other. In a gas, particles are far apart and move freely.",
    ],
    [
      "Энэ хичээлийн дараа дасгал хий, дараа нь сэдвийн шалгалт өг.",
      "After this lesson, try the practice questions, then the topic test.",
    ],
  ]),
  lesson("changes-of-state", "Төлөв өөрчлөгдөх", "Changes of state", [
    [
      "Энэ хичээл ажлын бүтэц. Албан ёсны Cambridge зорилт биш.",
      "This lesson is a working classroom page. It is not an official Cambridge objective.",
    ],
    [
      "Melting, freezing, boiling, evaporation, condensation нь төлөвийн өөрчлөлт. Бодис өөрөө өөрчлөгдөхгүй. Мөс, шингэн ус, water vapour бүгд ус.",
      "Melting, freezing, boiling, evaporation and condensation are changes of state. The substance stays the same substance. Ice, liquid water and water vapour are all water.",
    ],
    [
      "Буцлах нь boiling point дээр шингэний бүх хэсэгт явагдана. Дотор нь хийн бөмбөлөг үүснэ. Уурших нь гадаргаас, boiling point-оос доош ч явж болно.",
      "Boiling happens throughout a liquid when it reaches its boiling point. Bubbles of gas form inside the liquid. Evaporation can happen at the surface, even below the boiling point.",
    ],
    [
      "Нойтон даавуу дулаан өдөр хатна, учир нь ус гадаргаас ууршина. Даавуу 100 °C хүрэх шаардлагагүй.",
      "A wet cloth dries on a warm day because water evaporates from the surface. The cloth does not need to reach 100 °C.",
    ],
    [
      "Энэ хичээлийн дараа дасгал хий, дараа нь сэдвийн шалгалт өг.",
      "After this lesson, try the practice questions, then the topic test.",
    ],
  ]),
  lesson("reversible-irreversible", "Буцах ба үл буцах өөрчлөлт", "Reversible and irreversible changes", [
    [
      "Энэ хичээл ажлын бүтэц. Албан ёсны Cambridge жагсаалт биш.",
      "This lesson is a working classroom page. It is not an official Cambridge list.",
    ],
    [
      "Буцах өөрчлөлтийг буцааж болно. Мөс хайлах нь буцна, учир нь ус дахин хөлдөнө. Бодис ус хэвээр.",
      "A reversible change can be undone. Melting ice is reversible because the water can freeze again. The substance is still water.",
    ],
    [
      "Сахар усанд уусах нь физик өөрчлөлт. Усыг ууршуулбал сахар буцаж гарна. Энэ өөрчлөлт буцна.",
      "Dissolving sugar in water is a physical change. We can get the sugar back by evaporating the water. That change is reversible.",
    ],
    [
      "Цаас шатах нь үл буцах. Үнс гэсэн шинэ бодис үүснэ. Үнсийг дахин цаас болгож чадахгүй.",
      "Burning paper is not reversible. A new substance, ash, is made. We cannot turn the ash back into paper.",
    ],
    [
      "Энэ хичээлийн дараа дасгал хий, дараа нь сэдвийн шалгалт өг.",
      "After this lesson, try the practice questions, then the topic test.",
    ],
  ]),
  lesson("mixtures-separation", "Холимог ба ялгах", "Mixtures and separation", [
    [
      "Энэ хичээл ангийн ажлын сэдэв. Stage 6 химийн албан ёсны гарчиг биш.",
      "This is a working classroom topic. It is not an official Stage 6 chemistry heading.",
    ],
    [
      "Холимогт хоёр буюу түүнээс олон бодис химийн холбоогүй байна. Бодис бүр өөрийн шинжээ хадгалж болно. Холимгийг ихэвчлэн физик аргаар ялгана.",
      "A mixture contains two or more substances that are not chemically joined. Each substance can keep its own properties. We can often separate a mixture by a physical method.",
    ],
    [
      "Шигших нь бөөмийн хэмжээгээр ялгана. Шүүх нь уусдаггүй хатуу бодисыг шингэнээс ялгана. Соронз төмрийн үртсийг элснээс ялгана.",
      "Sieving separates by particle size. Filtering separates an insoluble solid from a liquid. A magnet can separate iron filings from sand.",
    ],
    [
      "Давстай ус бол холимог. Усыг ууршуулбал давс үлдэнэ. Холих нь химийн урвалтай адилгүй.",
      "Salt water is a mixture. If we evaporate the water, salt is left behind. Mixing is not the same as a chemical reaction.",
    ],
    [
      "Энэ хичээлийн дараа дасгал хий, дараа нь сэдвийн шалгалт өг.",
      "After this lesson, try the practice questions, then the topic test.",
    ],
  ]),
  lesson("solutions-dissolving", "Уусмал ба уусах", "Solutions and dissolving", [
    [
      "Энэ хичээл ажлын бүтэц. Албан ёсны Cambridge хичээл биш.",
      "This lesson is a working classroom page. It is not an official Cambridge lesson.",
    ],
    [
      "Хатуу бодис уусахад алга болоогүй, уусмалд хэвээр байна. Хатуу бодис бол solute. Шингэн бол solvent. Холимог бол solution.",
      "When a solid dissolves, it is still present in the solution. The solid is the solute. The liquid is the solvent. The mixture is the solution.",
    ],
    [
      "Олон хатуу бодис дулаан усанд илүү хурдан, эсвэл илүү их хэмжээгээр уусна. Дулаан усанд бөөмс илүү энергитэй, хурдан хөдөлнө. Тиймээс solute solvent-тэй хурдан холилдоно.",
      "Many solids dissolve faster, or in a greater amount, in warmer water. In warmer water the particles have more energy and move faster, so the solute mixes into the solvent more quickly.",
    ],
    [
      "Хутгах нь уусалтыг түргэсгэнэ, учир нь хатуу бодисын хажууд шинэ solvent очно. Fair test-д сахар, усны хэмжээг ижил байлгана.",
      "Stirring also helps dissolving, because it brings fresh solvent next to the solid. A fair test keeps the amount of sugar and water the same.",
    ],
    [
      "Энэ хичээлийн дараа дасгал хий, дараа нь сэдвийн шалгалт өг.",
      "After this lesson, try the practice questions, then the topic test.",
    ],
  ]),
  lesson("chemical-changes", "Химийн өөрчлөлт", "Chemical changes", [
    [
      "Энэ хичээл ажлын бүтэц. Албан ёсны Cambridge зорилт биш.",
      "This lesson is a working classroom page. It is not an official Cambridge objective.",
    ],
    [
      "Химийн урвалд reactants гэж нэрлэгдэх бодисууд харилцан үйлчилж, products гэж нэрлэгдэх шинэ бодис үүснэ.",
      "In a chemical reaction, substances called reactants interact and new substances, called products, form.",
    ],
    [
      "Энэ түвшинд химийн урвалын нотолгоо нь хий гарах, өнгө өөрчлөгдөх, температур өөрчлөгдөхөөр хязгаарлагдана.",
      "At this stage, evidence of a chemical reaction is limited to a gas being produced, a colour change, or a change in temperature.",
    ],
    [
      "Шатах нь химийн өөрчлөлт. Элс, ус холих нь биш. Хоёр бодис нэмэх бүрд химийн урвал явагдахгүй.",
      "Burning is a chemical change. Mixing sand and water is not. Adding two substances together does not always make a chemical reaction.",
    ],
    [
      "Энэ хичээлийн дараа дасгал хий, дараа нь сэдвийн шалгалт өг.",
      "After this lesson, try the practice questions, then the topic test.",
    ],
  ]),
  lesson("acids-alkalis", "Хүчил ба шүлт", "Acids and alkalis", [
    [
      "Энэ бол EduMongolia-ийн ангийн ажлын сэдэв. Cambridge Primary Science 0097 framework-ийн Stage 6 химийн learning objective-д хүчил, шүлт байхгүй.",
      "This is an EduMongolia working classroom topic. Acids and alkalis are not Stage 6 chemistry learning objectives in the Cambridge Primary Science 0097 framework.",
    ],
    [
      "Ангид хүчил исгэлэн, шүлт саван шиг санагдана гэж ярьдаг. Сургуульд лабораторийн шингэнийг хэзээ ч амтлахгүй. Indicator хэрэглэнэ.",
      "A common classroom idea is that acids taste sour and alkalis feel soapy. In school we never taste a laboratory liquid. We use an indicator.",
    ],
    [
      "Universal indicator хүчилд улаан эсвэл улбар шар, шүлтэд хөх эсвэл ягаан. Litmus paper бол өөр indicator.",
      "Universal indicator is red or orange in acid and blue or purple in alkali. Litmus paper is another indicator.",
    ],
    [
      "Цуу бол түгээмэл хүчил. Савангийн уусмал бол түгээмэл шүлт. Ангид эдгээр шингэнтэй ажиллахдаа нүдний хамгаалалт зүүнэ.",
      "Vinegar is a common acid. Soap solution is a common alkali. Always wear eye protection when using these liquids in class.",
    ],
    [
      "Энэ хичээлийн дараа дасгал хий, дараа нь сэдвийн шалгалт өг.",
      "After this lesson, try the practice questions, then the topic test.",
    ],
  ]),
  lesson("everyday-materials", "Өдөр тутмын материал", "Everyday materials", [
    [
      "Энэ хичээл ажлын бүтэц. Албан ёсны Cambridge жагсаалт биш.",
      "This lesson is a working classroom page. It is not an official Cambridge list.",
    ],
    [
      "Материалыг шинж чанараар нь сонгоно. Тогооны ёроол дулаан дамжуулна. Бариул дулаан муу дамжуулна, ингэснээр барьж болно.",
      "We choose a material because of its properties. A cooking pan needs a base that conducts heat. The handle should not conduct heat well, so we can hold it.",
    ],
    [
      "Цахилгаан утасны металл цахилгаан дамжуулна. Гаднах хуванцар дамжуулахгүй. Хуванцар бол insulator.",
      "Electrical wires use a metal that conducts electricity, covered with plastic that does not. The plastic is an insulator.",
    ],
    [
      "Цонх шилэн, учир нь шил тунгалаг. Борооны цув хуванцар эсвэл боловсруулсан даавуу, учир нь ус амархан нэвтрүүлэхгүй.",
      "A window is glass because glass is transparent. A raincoat is plastic or treated fabric because those materials do not let water through easily.",
    ],
    [
      "Энэ хичээлийн дараа дасгал хий, дараа нь сэдвийн шалгалт өг.",
      "After this lesson, try the practice questions, then the topic test.",
    ],
  ]),
];
