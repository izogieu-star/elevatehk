CREATE TABLE public.stories (
  id text PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 40),
  level integer NOT NULL CHECK (level BETWEEN 1 AND 6),
  position integer NOT NULL,
  title text NOT NULL,
  title_zh text NOT NULL,
  picture text NOT NULL,
  body text NOT NULL,
  glossary jsonb NOT NULL DEFAULT '{}'::jsonb,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb
);
CREATE INDEX stories_order_idx ON public.stories (level, position);
GRANT SELECT ON public.stories TO anon, authenticated;
GRANT ALL ON public.stories TO service_role;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY stories_read ON public.stories FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.stories (id, level, position, title, title_zh, picture, body, glossary, questions) VALUES
('lost-kite', 1, 1, 'The Lost Kite', '不見了的風箏', '🪁',
 'Mei has a red kite. It is windy today. She runs to the park with her brother, Tim. The kite goes up, up, up! It looks like a tiny bird in the sky. Then the string snaps. The kite flies away and lands in a tall tree. Mei is sad. Tim is brave. He wants to climb the tree, but Mum says, “No, it is not safe.” A kind man comes with a long stick. He pokes the kite, and it falls down. Mei says, “Thank you!” She hugs her kite. Next time, she will hold the string tight.',
 '{"kite":"風箏","red":"紅色的","windy":"大風的","today":"今天","runs":"跑","park":"公園","brother":"兄弟","tiny":"極小的","bird":"鳥","sky":"天空","string":"線","snaps":"斷開","flies":"飛","away":"離開","lands":"落在","tall":"高的","tree":"樹","sad":"傷心的","brave":"勇敢的","climb":"爬","mum":"媽媽","safe":"安全的","kind":"仁慈的","man":"男人","long":"長的","stick":"棍子","pokes":"戳","falls":"掉下","hugs":"擁抱","hold":"握住","tight":"緊緊地","next":"下一次","thank":"多謝"}'::jsonb,
 '[{"q":"What colour is Mei’s kite?","options":["Red","Blue","Green"],"answer":0},{"q":"Where does the kite land?","options":["On a bus","In a tall tree","In the sea"],"answer":1},{"q":"Who gets the kite down?","options":["Tim","Mum","A kind man"],"answer":2}]'::jsonb),
('grandpa-breakfast', 1, 2, 'Breakfast for Grandpa', '給爺爺的早餐', '🍳',
 'It is Sunday morning. Grandpa is still asleep. Ben and Lily want to make breakfast for him. Ben puts bread in the toaster. Lily pours milk into a cup. Oh no! The milk spills on the table. “Quick, get a cloth!” says Ben. They wipe the table and try again. Soon the toast is hot and the egg is ready. They carry the tray to Grandpa’s room. Grandpa opens his eyes and smiles. “This is delicious!” he says. “You are very kind.” Ben and Lily feel proud. Next Sunday, they will make noodles.',
 '{"sunday":"星期日","morning":"早上","grandpa":"爺爺","still":"仍然","asleep":"睡著了","breakfast":"早餐","bread":"麵包","toaster":"多士爐","pours":"倒","milk":"牛奶","cup":"杯","spills":"濺出","table":"桌子","quick":"快","cloth":"抹布","wipe":"抹","try":"嘗試","again":"再次","soon":"很快","toast":"多士","hot":"熱的","egg":"雞蛋","ready":"準備好","carry":"拿著","tray":"托盤","room":"房間","opens":"張開","eyes":"眼睛","smiles":"微笑","delicious":"美味的","kind":"仁慈的","proud":"自豪的","noodles":"麵條","make":"做"}'::jsonb,
 '[{"q":"What day is it?","options":["Monday","Sunday","Friday"],"answer":1},{"q":"What spills on the table?","options":["Milk","Tea","Soup"],"answer":0},{"q":"How do Ben and Lily feel at the end?","options":["Tired","Worried","Proud"],"answer":2}]'::jsonb),
('ferry-fog', 2, 1, 'The Ferry and the Fog', '渡輪與大霧', '⛴️',
 'Every Saturday, Ka Yan takes the ferry to Cheung Chau to visit her aunt. Today, the sea is covered in thick fog. She cannot see the island at all. The ferry moves slowly and blows its horn. Honk! Honk! A little boy next to her looks worried. “Are we lost?” he asks. Ka Yan shakes her head. “The captain knows the way,” she says. “Listen to the horn. It tells other boats where we are.” She shares her biscuits with him, and they count the honks together. After twenty honks, the fog lifts. The island appears, green and bright. Her aunt is waving on the pier. “You were brave,” Ka Yan tells the boy. He smiles. “So were you!”',
 '{"every":"每個","saturday":"星期六","ferry":"渡輪","visit":"探望","aunt":"阿姨","today":"今天","sea":"海","covered":"覆蓋","thick":"濃厚的","fog":"霧","island":"島","moves":"移動","slowly":"慢慢地","blows":"吹響","horn":"汽笛","little":"小的","boy":"男孩","worried":"擔心的","lost":"迷路","asks":"問","shakes":"搖","head":"頭","captain":"船長","knows":"知道","way":"路","listen":"聽","tells":"告訴","boats":"船","shares":"分享","biscuits":"餅乾","count":"數","honks":"鳴笛聲","honk":"鳴笛聲","together":"一起","twenty":"二十","lifts":"散去","appears":"出現","green":"綠色的","bright":"明亮的","waving":"揮手","pier":"碼頭","brave":"勇敢的","smiles":"微笑"}'::jsonb,
 '[{"q":"Why can’t Ka Yan see the island?","options":["It is night","There is thick fog","She is asleep"],"answer":1},{"q":"What does the horn do?","options":["It tells other boats where the ferry is","It wakes the captain","It scares the fish"],"answer":0},{"q":"What does Ka Yan share with the boy?","options":["Her umbrella","Her book","Her biscuits"],"answer":2}]'::jsonb);