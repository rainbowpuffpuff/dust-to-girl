# From dust to girl

A small AI that learned to paint portraits by cleaning paintings that we ruined. He belongs to the YouTube channel **Until It Clicks**.

![200 painted portraits of people who never lived](pictures/silence.jpg)

*200 handfuls of dust, and nobody says a word. This is what he paints when you leave him alone. None of these people ever lived.*

Every portrait on this page was painted by the small AI in this folder. We built him from nothing: 31.7 million numbers that started as pure chance, 87,604 old paintings to learn from, and 9 hours on one graphics card. There is no bigger AI hidden inside him.

## Bring him to your computer

You need Python (3.10 or newer) and about 2 GB of room, or 6 GB with everything that belongs to an NVIDIA card.

Press the green button "Code" on this page and then "Download ZIP" (or take `git clone`). Open a terminal in the new folder, and type:

```
python3 -m venv him
source him/bin/activate
pip install -r requirements.txt
python paint.py girl "pearl earring"
```

The picture is called `painting.png`. The first two lines give him a room of his own, so that nothing else on your computer changes. When you come back tomorrow, only the second one is needed. On Windows they are `py -m venv him` and `him\Scripts\activate`.

**No NVIDIA card?** He paints without one too, a picture takes about 10 seconds on a laptop. But on Linux, `pip` then loads 3 GB that you can't use. Type this before the line with `requirements.txt`, and it's only 250 MB:

```
pip install torch --index-url https://download.pytorch.org/whl/cpu
```

**You don't like terminals?** Then only one line, and he paints in your browser. Your computer does all the work, and nothing leaves it:

```
python3 docs/serve.py
```

Now open http://127.0.0.1:8520. There are two ways. **Just scroll** is the whole story, from the pearl in Vermeer's painting (which isn't one) to the last wipe. In **Play around** you rub the dust away yourself, turn his screws, whisper or scream at him, lie to him, and look into his head.

## The bet: there is no girl in this dust

```
python bet.py
```

![the dust from the start of the video, and the girl after 10, 20, 30, 40 and 50 wipes](pictures/bet.png)

On the left is the dust from the first second of the video. It is 49,152 random numbers, and nobody hid anything in it: the computer rolled a dice for every single one. Then the small AI hears "girl", "pearl earring" and "headscarf", and wipes fifty times.

![the dust turns into a girl and back into dust](pictures/bet.gif)

Look at the girl, then watch her go away again. She was never in there, and now you can't stop seeing her.

There is no old man in it either: `python bet.py --words man beard`. It works because he doesn't put her just anywhere. He puts her where the dust already looks a little bit like her. So do you.

**How we picked this dust:** we gave him 211 handfuls (numbers 0 to 209, and 263) and looked for a girl with a pearl you can see, two good eyes and a scarf. Number 263 is the one we liked best. That her scarf is blue was his idea: the wish only says girl, pearl earring, headscarf. With other dust the bet is harder to win: `python bet.py --dust 7`.

## Say something else

| type this | and you get |
|---|---|
| `python paint.py girl "pearl earring" --loud 0 1 2 8 30` | the same dust, louder and louder |
| `python paint.py man beard hat --dust 7` | another handful of dust |
| `python paint.py old man --many 40` | forty handfuls of dust, forty old men |
| `python paint.py girl --wipes 10` | he has to hurry |
| `python paint.py` | nobody says a word |

He knows twelve words: girl, man, child, old, pearl earring, headscarf, hat, beard, other earring, necklace, turned left and turned right. Every word is a switch, on or off, so you can say several at once.

## The five lines from the video

```python
for wipe in range(50):
    a = look(dust, "girl, pearl earring")   # which picture could be under this dust?
    b = look(dust, "girl")                  # and if nobody mentions the pearl?
    pearl = a - b                           # what did the word change?
    dust = wipe(b + 2 * pearl)              # wipe a little, in that direction. Please don't run
```

That is the whole trick. You find the real version of these lines in [`paint.py`](paint.py), in the function `paint`.

## The wall

![six rows and seven columns of portraits](pictures/wall.png)

Every row starts with the same dust, every grain in the same place. **From left to right** he wipes. **From top to bottom** I get louder: `x 0` means nobody mentions a pearl, `x 2` is what the five lines do, and `x 30` is a scream.

## Same dust, other words

![ten portraits out of the same dust](pictures/words.png)

## What is inside

He is a network of the kind people call a [U-Net](https://arxiv.org/abs/1505.04597). Think of a house with four floors. On the top floor he looks at the picture from very close, 64 x 64 spots. On every floor below he takes a step back: 32 x 32, 16 x 16, and in the cellar 8 x 8. There he sees the whole face at once, but no details any more. So on the way down he leaves notes on every floor, and on the way up he collects them again.

| floor | one spot is as big as | maps of the picture | of his numbers |
|---|---|---|---|
| 64 x 64 spots | 2 x 2 dots, the light on a pearl | 64 | 0.6 million |
| 32 x 32 spots | 4 x 4 dots, the dark of an eye | 192 | 3.7 million |
| 16 x 16 spots | 8 x 8 dots, most of an eye | 384 | 15.7 million |
| 8 x 8 spots | 16 x 16 dots, half a cheek | 384 | 11.5 million |

On the two lower floors every spot also looks at every other spot. That's how the left eye knows where the right eye is.

He gets told two things: how much dust there is, and which words somebody said. He hears both on every floor.

**He paints dot by dot.** The big ones clean a small, squeezed version of the picture and blow it up at the end. Ours is small enough to clean the picture itself, so there is no second network in between, and everything you see in the video is really what he works on.

**The notes matter.** We took them away, one floor at a time, and let him paint the same six girls again. Without the notes from the top floor nothing comes out but coloured dust. Without those from the second floor there are clouds with a face in them, and without those from the third a smear. The ones from the cellar he hardly misses.

**Some of his maps found parts of a face by themselves.** Nobody ever told him what an eye is. But on the floor with 32 x 32 spots there is one map whose brightest spot lies on an eye in 73 of 100 portraits. If it only guessed, that would be 9. For the mouth, the best map gets 74 instead of 13, for the nose 44 instead of 4. For the pearl it's only 18, but on the twin without the pearl it lets go of the place.

## How he learned it

![the same handfuls of dust, painted by him at different ages](pictures/years.jpg)

He never painted anything while he was learning. We took a real portrait, threw dust on it, and asked him one question: *which picture is under this dust?* Then the next portrait, with more dust or less. In [`train.py`](train.py) these are four lines: ruin, look, how wrong, learn from it.

| | |
|---|---|
| Portraits | 87,604 heads out of paintings in the public domain. 1,000 more are hidden for the exam |
| Ruined | 28,839,552 times |
| Time | 9 hours on one graphics card (RTX 5070 Ti) |
| Electricity | 2.4 kWh for the card |
| The painter | 31.7 million numbers, a file of 63 MB |
| Size of a picture | 128 x 128 dots |

Six things helped him:

- **Mostly half ruined.** Under a little dust everybody can see the girl. Under nothing but dust nobody can. He learns the most in between, so that's where most of his lessons were.
- **Sometimes nobody says anything.** One word in ten gets lost, and at every eighth portrait we say nothing at all. That's how he learned to work in silence, and without that the trick with the loudness would not work.
- **Twins.** Women with pearls are different from other women in many ways: finer clothes, hair pinned up, other centuries. If he only saw those, the word "pearl earring" would also mean velvet and curls. So 2,245 girls with a pearl have a twin: the same painting, but we painted the pearl out ([`twins.py`](twins.py)). He sees both, one with the word and one without. What's the difference? Nothing but the pearl.
- **Look carefully there.** The pearl is tiny, about one hundredth of the picture. Mistakes around it count five times.
- **First the ear, then the pearl.** While he paints, he hears "pearl earring" only from the eleventh wipe on. If we say it while there is nothing but dust, he doesn't hang a pearl on the girl. He paints another girl.
- **Bent pictures, and we admit it.** Every third portrait gets tilted, pushed, or put in another light, so that he can't learn it by heart. When we do that, we tell him with a secret switch. When he paints, the switch is off, and so his own pictures are straight.

## The school

In 2022 somebody asked the head of one of the big picture AIs if they had the artists' consent. ["No. There isn't really a way to get a hundred million images and know where they're coming from,"](https://petapixel.com/2022/12/21/midjourny-founder-admits-to-using-a-hundred-million-images-without-consent/) was the answer. For ours there is a list.

The portraits come from [PD12M](https://huggingface.co/datasets/Spawning/PD12M), a collection of twelve million pictures that belong to everybody. We looked for heads in paintings there, cut them out so that the eyes always sit at the same height, and threw out photos, drawings, doubles and everything that wasn't a painted face. 95,222 were left. Most of them were scanned for [Wikimedia Commons](https://commons.wikimedia.org), the others come straight from about a hundred museums.

The paintings themselves are not in this folder, only the list: [`school/school.csv.gz`](school) says for every single portrait where it is, where it comes from, and that it is in the public domain or CC0.

**Who wrote the words?** Another AI, one that is good at looking ([SigLIP 2](https://arxiv.org/abs/2502.14786)). We showed it some hundred heads for each word and said yes or no, and then it went through all of them. Afterwards we checked a hundred portraits for each word by eye: between 87 and 98 of them were right, for the pearl earring 90. If it wasn't sure, we say nothing. And if something shines at her ear and nobody can tell what it is, she stays at home: that happened to 6,683 portraits, and it's why he learned from 87,604 and not from 94,222.

## Does he copy?

We looked for copies. He painted 10,000 pictures, and we held each one against all 87,604 portraits he learned from, also in the mirror, in two ways: what another AI sees in them, and the plain colours.

A real copy gives itself away, because both ways point at the same portrait. We tried that with copies we had made ourselves, tilted and in other light: 63 of 100 were caught like this. Of his 10,000 pictures it was seven, less than one in a thousand. Among portraits he has never seen, which can't be copies, it's five in a thousand. We looked at the seven pairs, and all seven show two different people.

That doesn't prove that he never copies, and the check misses more than a third of our own copies. But we haven't found one. He does paint what he saw a lot of, and it shows: in their plain colours, 4 of 100 of his pictures are closer to some portrait in his school than 99 of 100 portraits he has never seen are. For somebody who never copies and never leans on anything, it would be 1.

He has never seen Vermeer's *Girl with a Pearl Earring*. She sneaked into the harvest four times, as four different photos and copies, and four times we threw her out. Then we compared the painting with every single portrait that was left. The four copies agree with it in 39 to 187 little points. None of the 95,222 others agrees in more than 7.

And a girl with a pearl earring *and* a headscarf? As far as we know there are only 19 of those among his portraits. He has to put her together himself. A third of those 10,000 pictures had exactly these three words. The one most like Vermeer's girl is still less like her than the closest portrait in his school is.

## What he can't do

- **He forgets the pearl.** We asked 4,000 times for a girl with a pearl earring and a headscarf. In one picture out of three, another AI finds no pearl (and that AI isn't perfect either, it misses about 8 in 100).
- **He doesn't always listen.** Say "girl", and once in a while somebody with a beard looks back at you.
- **He brings friends.** Ask for a headscarf, and sometimes there's half a second face at the edge, or a baby. Our guess: a lot of the headscarves in his school belong to a mother with a child on her arm.
- **Hands are a disaster.** He went to a school for heads. When somebody leans a cheek on a hand, the hand is fog with fingers in it.
- **He knows twelve words, and "blue" isn't one of them.** Nor is your name.
- **He is small.** 128 x 128 dots, that's a picture as big as a thumbnail.

## Teach one of your own

You need an NVIDIA card with about 8 GB of memory (with less, try `--batch 32`), 16 GB of normal memory, and some patience.

```
pip install -r requirements.txt -r school/requirements.txt
python school/get_school.py --some 2000
python twins.py
python train.py --hours 1
python paint.py girl "pearl earring" --painter my_painter.pt
```

This is the small school: 2,000 portraits, loaded in about five minutes. He will learn them by heart, but you can see how it works. For the real one, leave out `--some 2000` and say `--hours 9`:

| | how long | |
|---|---|---|
| `python school/get_school.py` | a few hours | loads the paintings (about 83 GB), cuts out the heads and throws the rest away. It needs 10 GB of room, 5 GB stay. Stop it whenever you like, it goes on where it was |
| `python twins.py` | seconds | paints the pearls out |
| `python train.py --hours 9` | 9 hours | after ten minutes the first faces look back at you |

While he learns, he keeps a diary (`my_painter/`): the same 64 handfuls of dust again and again, how wrong he still is, and what the electricity meter says. If the computer goes off, `python train.py --go-on` continues where he stopped.

**On Windows**, `pip` brings a version of PyTorch that doesn't know your graphics card. For painting that's enough. For teaching, get the right line for your card [from PyTorch](https://pytorch.org/get-started/locally/), before everything else.

## Did we cheat?

A little, and you should know how.

- **The dust of the bet is chosen.** Most handfuls aren't that polite. Try `--dust 7`, `--dust 8`, `--dust 9`.
- **He hears about the pearl late, and he gets twins.** Without these two tricks the word changes half the picture. With them, it mostly changes the ear.
- **The words come from another AI,** and some of them are wrong.
- **An AI helped us build this one.** We wrote nearly all of the code together with Claude. The company behind it, Anthropic, was sued over the books its AI learned from. In 2026 a judge [approved a settlement of 1.5 billion dollars](https://techcrunch.com/2026/07/20/anthropics-landmark-1-5b-copyright-settlement-is-approved/).

## And the big ones?

Stable Diffusion and machines of this kind work with the same idea. What's different:

- They hear whole sentences, not twelve switches.
- They learned from hundreds of millions of photos and paintings, and many of the people who made those were never asked. Ours only learned from old paintings that belong to everybody.
- Most of them clean a small, squeezed version of the picture and blow it up at the end.

## What is in this folder

| | |
|---|---|
| `bet.py` | the bet: no girl, and you see her anyway |
| `paint.py` | the five lines, and everything you can type |
| `model.py` | the painter himself, with explanations |
| `train.py` | how he learns |
| `diary.py` | writes down what he can do at every age, and what it costs |
| `twins.py` | paints the pearls out |
| `unpack.py` | opens the portraits |
| `wall.py` | makes the pictures on this page |
| `pictures.py` | from numbers to pictures |
| `export.py` | packs him for the web page |
| `school/` | the list of all portraits, and what you need to build the school again |
| `docs/` | the web page: he runs in your browser |
| `painter.pt` | the painter himself |

## Where the ideas come from

- Throw dust on a picture and learn the way back: [Sohl-Dickstein and others, 2015](https://arxiv.org/abs/1503.03585)
- The version that made it work: [Ho, Jain and Abbeel, 2020](https://arxiv.org/abs/2006.11239)
- The house with the notes on every floor: [Ronneberger, Fischer and Brox, 2015](https://arxiv.org/abs/1505.04597)
- How a network like this listens to a word, and attention on the lower floors: [Dhariwal and Nichol, 2021](https://arxiv.org/abs/2105.05233)
- Only wipe, never throw new dust, and the same dust always gives the same picture: [Song, Meng and Ermon, 2020](https://arxiv.org/abs/2010.02502)
- Look twice, with the word and without it, and exaggerate the difference: [Ho and Salimans, 2022](https://arxiv.org/abs/2207.12598)
- Say the word later, when there is something to see: [Kynkäänniemi and others, 2024](https://arxiv.org/abs/2404.07724)
- Ask for the change instead of the grains: [Salimans and Ho, 2022](https://arxiv.org/abs/2202.00512)
- More dust for bigger pictures: [Hoogeboom, Heek and Salimans, 2023](https://arxiv.org/abs/2301.11093)
- Mostly half ruined: [Esser and others, 2024](https://arxiv.org/abs/2403.03206)
- Bend the pictures and tell him: [Karras and others, 2022](https://arxiv.org/abs/2206.00364)
- Search for copies: [Carlini and others, 2023](https://arxiv.org/abs/2301.13188) and [Somepalli and others, 2022](https://arxiv.org/abs/2212.03860)
- Clean a squeezed picture instead of the big one: [Rombach and others, 2021](https://arxiv.org/abs/2112.10752)
- The portraits: [Meyer and others, 2024](https://arxiv.org/abs/2410.23144). The face finder: [YuNet](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet)

The code and the trained painter are free to use (MIT licence). The paintings are in the public domain.
