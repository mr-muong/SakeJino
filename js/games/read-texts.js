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
  },
};
