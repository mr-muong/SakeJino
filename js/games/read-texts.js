// Short reading texts for the English units (THIET-KE-DOC-VIET.md), our own, written around each unit's words and
// sentence pattern (not copied from the book). Key: the unit number (grade 2: 1..16; grade 3: 100 + n).
// q: [question, right answer, other answers...]. A unit without a text reads its pattern sentences instead.
export const READ_TEXTS = {
  1: {
    text: ['It is Nam\'s birthday party.', 'There is a big cake.', 'There is pizza and popcorn too.', 'Nam has a gift and a card.', 'The popcorn is yummy!'],
    vi: 'Hôm nay là tiệc sinh nhật của Nam. Có một cái bánh kem to, có cả pizza và bỏng ngô. Nam có một món quà và một tấm thiệp. Bỏng ngô ngon quá!',
    q: [['Whose party is it?', 'Nam\'s party', 'Mai\'s party'], ['What is big?', 'the cake', 'the gift', 'the card'], ['Is the popcorn yummy?', 'Yes', 'No']],
  },
  2: {
    text: ['Mai is in the backyard.', 'She is flying a kite.', 'Her kitten is under the tree.', 'Tom is riding a bike.', 'A bird is in the tree.'],
    vi: 'Mai ở sân sau. Bạn ấy đang thả diều. Mèo con của bạn ấy ở dưới gốc cây. Tom đang đạp xe. Một con chim đậu trên cây.',
    q: [['What is Mai flying?', 'a kite', 'a ball', 'a bike'], ['Where is the kitten?', 'under the tree', 'on the bike'], ['Is Tom riding a bike?', 'Yes', 'No']],
  },
  3: {
    text: ['Let\'s go to the sea!', 'The sun is hot.', 'Ben plays on the sand.', 'He can see a boat with a big sail.', 'He has a shell and a crab.'],
    vi: 'Cùng ra biển nào! Mặt trời nóng. Ben chơi trên cát. Bạn ấy nhìn thấy một con thuyền có cánh buồm to. Bạn ấy có một vỏ sò và một con cua.',
    q: [['Where does Ben play?', 'on the sand', 'in the river'], ['What has a big sail?', 'the boat', 'the crab', 'the shell'], ['Is the sun hot?', 'Yes', 'No']],
  },
  4: {
    text: ['Lan lives in the countryside.', 'She can see a river and a road.', 'There is a hen in the field.', 'After the rain, she can see a rainbow.'],
    vi: 'Lan sống ở miền quê. Bạn ấy nhìn thấy dòng sông và con đường. Có một con gà mái trên cánh đồng. Sau cơn mưa, bạn ấy nhìn thấy cầu vồng.',
    q: [['What can Lan see after the rain?', 'a rainbow', 'a boat', 'a kite'], ['Where is the hen?', 'in the field', 'in the river'], ['Is there a road?', 'Yes', 'No']],
  },  5: {
    text: ['We are in the classroom.', 'Nam has a book and a pen.', 'Mai is drawing a square.', 'Ben is doing a quiz.', 'The teacher asks a question.'],
    vi: 'Chúng mình đang ở trong lớp học. Nam có một quyển sách và một cây bút. Mai đang vẽ hình vuông. Ben đang giải câu đố. Cô giáo hỏi một câu.',
    q: [['What is Mai drawing?', 'a square', 'a queen', 'a book'], ['What is Ben doing?', 'a quiz', 'music', 'chess'], ['Does Nam have a pen?', 'Yes', 'No']],
  },
  6: {
    text: ['This is Tom\'s farm.', 'There is a cow and a pig.', 'There are six ducks.', 'Is there a fox?', 'No, there isn\'t.', 'The fox is in the box!'],
    vi: 'Đây là nông trại của Tom. Có một con bò và một con lợn. Có sáu con vịt. Có con cáo không? Không có. Con cáo ở trong cái hộp!',
    q: [['How many ducks are there?', 'six', 'two', 'ten'], ['Where is the fox?', 'in the box', 'on the cow'], ['Is there a pig?', 'Yes', 'No']],
  },
  7: {
    text: ['Mum is in the kitchen.', 'There is bread, jam and honey.', 'Linh wants juice.', 'Pass me the milk, please.', 'Here you are!'],
    vi: 'Mẹ ở trong bếp. Có bánh mì, mứt và mật ong. Linh muốn uống nước ép. Đưa cho con cốc sữa với. Của con đây!',
    q: [['Where is Mum?', 'in the kitchen', 'in the village'], ['What does Linh want?', 'juice', 'water', 'jelly'], ['Is there honey?', 'Yes', 'No']],
  },
  8: {
    text: ['I live in a village.', 'My friend can play the violin.', 'I can play volleyball.', 'Can you draw a van?', 'Yes, I can!'],
    vi: 'Tớ sống ở một ngôi làng. Bạn tớ chơi được đàn vi-ô-lông. Tớ chơi được bóng chuyền. Bạn có vẽ được xe tải nhỏ không? Có, tớ vẽ được!',
    q: [['Where do I live?', 'in a village', 'at the zoo'], ['What can my friend play?', 'the violin', 'chess', 'volleyball'], ['Can I play volleyball?', 'Yes', 'No']],
  },
  9: {
    text: ['We are at the grocery store.', 'Mum wants some rice and apples.', 'I want some yogurt.', 'My brother wants a yoyo.', 'We put it all in a bag.'],
    vi: 'Chúng mình ở cửa hàng thực phẩm. Mẹ muốn mua gạo và táo. Tớ muốn ít sữa chua. Anh tớ muốn một con quay yo-yo. Chúng mình bỏ tất cả vào túi.',
    q: [['What do I want?', 'yogurt', 'a yoyo', 'rice'], ['What does my brother want?', 'a yoyo', 'apples', 'a bag'], ['Does Mum want rice?', 'Yes', 'No']],
  },
  10: {
    text: ['Today we go to the zoo.', 'I can see a zebra and a lion.', 'The monkey is funny.', 'The elephant is big.', 'Do you like the zoo?', 'Yes, I do!'],
    vi: 'Hôm nay chúng mình đi sở thú. Tớ nhìn thấy ngựa vằn và sư tử. Con khỉ thật buồn cười. Con voi thật to. Bạn có thích sở thú không? Có, tớ thích!',
    q: [['Where do we go?', 'to the zoo', 'to the sea'], ['What animal is big?', 'the elephant', 'the monkey', 'the zebra'], ['Is the monkey funny?', 'Yes', 'No']],
  },
  11: {
    text: ['The children are in the playground.', 'Lan and Mai are skipping.', 'Nam is sliding.', 'Two boys are riding bikes.', 'They are happy.'],
    vi: 'Các bạn nhỏ đang ở sân chơi. Lan và Mai đang nhảy dây. Nam đang chơi cầu trượt. Hai bạn trai đang đạp xe. Các bạn rất vui.',
    q: [['What are Lan and Mai doing?', 'skipping', 'sliding', 'singing'], ['Who is sliding?', 'Nam', 'Lan', 'Mai'], ['Are they happy?', 'Yes', 'No']],
  },
  12: {
    text: ['We are at the cafe.', 'The cake is on the table.', 'The grapes are on a plate.', 'Dad has a cup of tea.', 'I have a cookie.'],
    vi: 'Chúng mình ở quán cà phê. Cái bánh ở trên bàn. Chùm nho ở trên đĩa. Bố có một tách trà. Tớ có một cái bánh quy.',
    q: [['Where is the cake?', 'on the table', 'on the plate'], ['What does Dad have?', 'a cup of tea', 'a cookie', 'grapes'], ['Are the grapes on a plate?', 'Yes', 'No']],
  },
  13: {
    text: ['It is maths time.', 'I have eleven pens.', 'Mai has twelve books.', 'What number is it?', 'It is fifteen!'],
    vi: 'Đến giờ học toán. Tớ có mười một cây bút. Mai có mười hai quyển sách. Đó là số mấy? Đó là số mười lăm!',
    q: [['How many pens do I have?', 'eleven', 'twelve', 'fifteen'], ['How many books does Mai have?', 'twelve', 'eleven', 'ten'], ['Is it maths time?', 'Yes', 'No']],
  },
  14: {
    text: ['This is my family.', 'This is my father and my mother.', 'My brother is ten.', 'My sister is a baby.', 'I love my family.'],
    vi: 'Đây là gia đình tớ. Đây là bố và mẹ tớ. Anh tớ mười tuổi. Em gái tớ còn là em bé. Tớ yêu gia đình tớ.',
    q: [['How old is my brother?', 'ten', 'twelve', 'nine'], ['Who is a baby?', 'my sister', 'my brother', 'my mother'], ['Do I love my family?', 'Yes', 'No']],
  },
  15: {
    text: ['We are in the clothes shop.', 'I want a new hat.', 'Where are the shoes?', 'Over there, near the socks.', 'Mum likes the red dress.'],
    vi: 'Chúng mình ở cửa hàng quần áo. Tớ muốn một cái mũ mới. Đôi giày ở đâu? Ở đằng kia, gần đôi tất. Mẹ thích cái váy đỏ.',
    q: [['What do I want?', 'a hat', 'a dress', 'socks'], ['Where are the shoes?', 'near the socks', 'on the table'], ['Does Mum like the dress?', 'Yes', 'No']],
  },
  16: {
    text: ['We are at the campsite.', 'Our tent is near the river.', 'The teapot is near the fire.', 'At night we can see the stars.', 'I have a torch in my backpack.'],
    vi: 'Chúng mình ở khu cắm trại. Lều của chúng mình ở gần con sông. Ấm trà ở gần lửa trại. Buổi tối chúng mình nhìn thấy các ngôi sao. Tớ có một cái đèn pin trong ba lô.',
    q: [['Where is the tent?', 'near the river', 'near the fire'], ['What is in my backpack?', 'a torch', 'a map', 'a blanket'], ['Can we see the stars at night?', 'Yes', 'No']],
  },
};
