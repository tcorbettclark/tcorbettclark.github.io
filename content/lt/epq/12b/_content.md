# 12b - Generative AI

## Introduction

Generative AI refers to a branch of artificial intelligence, which uses huge neural networks (of the order of a trillion weights) trained on massive datasets, which can generate new content, such as text, images, music, and code. Unlike the traditional machine learning which we have so far studied, which is designed to analyse or classify existing data, for example identifying a cat or a dog in an image, generative AI generates entirely new outputs based on user prompts, such as “Draw an image of a dog chasing a cat”.

The launch of ChatGPT in November 2022 brought the most popular form of generative AI, Large Language Models (LLMs), into the spotlight, by making them available to the general public worldwide. The LLM at the heart of ChatGPT was GPT-3.5, where GPT stands for Generative Pre-trained Transformer (see later). Such an LLM can write essays, computer code, or chat with you by predicting what words come next, one after the other.

During its training phase, the LLM reads billions of pages of text from books, websites, and articles (roughly the entire content of the internet). This is equivalent to trillions ($10^{12}$) of words.

It’s difficult to comprehend how massive a dataset consisting of a trillion words is. Perhaps one way to think about it is to work out how long a trillion *seconds* is.

### Exercise

We all have a good grasp of the duration of 1 second. Let’s go up in powers of 3 to try and understand the significance of 1 trillion. When doing this exercise, round up your answers to the nearest integer in minutes, days or years.

1. How long is one thousand seconds, $10^3$ seconds, in minutes?
2. How long is one million seconds, $10^6$ seconds, in days?
3. How long is one billion seconds, $10^9$ seconds, in years?
4. How long is one trillion seconds, $10^{12}$ seconds, in years?

<details>
<summary>Show answers</summary>

1. 17 minutes.
2. 12 days.
3. 32 years.
4. 31,688 years, or about 32,000 years.

</details>

So, if it took an LLM one second to read a word and process it, it would require nearly 32,000 years to go through a dataset of one trillion words. The speed at which LLMs process data is obviously orders of magnitude faster than this. LLMs use special types of hardware, known as Graphics Processing Units (GPUs), originally developed for rendering 3D graphics in video games. (By a happy coincidence, it turns out that rendering 3D graphics and training LLMs relies on exactly the same mathematics: matrix-vector multiplication.)

## The transformer and the self-attention mechanism

The main component inside an LLM such as OpenAI’s GPT-3.5 (released as ChatGPT in November 2022) is a very large neural network (with many layers) using a special architecture called a **transformer** – see right-hand side of Figure 1 below.

![High-level workflow of Large Language Models, AI generated](images/high-level-workflow-of-large.jpeg)

*Figure 1: High-level workflow of Large Language Models. Source: Abdul Basit Noohani / Getty Images*

The algorithm which gives the transformer architecture its extraordinary processing power is the **self-attention mechanism**. This mechanism was first described in a paper written by eight computer scientists working at Google as recently as 2017, with the title “Attention Is All You Need”. (7 of the 8 authors of the paper subsequently left Google to start their own AI companies, while 1 joined OpenAI instead).

Self-attention enables transformers to weigh the importance of different words in a sentence relative to one another, through the “attention weightings” connecting them to each other. An LLM generates text using the principle of **next-word prediction**, predicting the most likely next word based on the text up to and including the current word. (In practice, chunks of words, known as “tokens”, are used instead but this makes little or no difference to the rest of the content in this Unit.)

By using the attention mechanism to focus on different parts of the input sentence **based on the current context** up to that point, an LLM is able to learn to differentiate between **different meanings of the same word**. An example is the word ‘bank’ in the two following sentences:

- **Sentence A:** “He sat by the **river bank** to fish.”
- **Sentence B:** “She deposited her money at the **bank**.”

### Sentence A: "He sat by the river bank..."

When the model arrives at the word **bank**, it looks backward at the words it has generated so far:

```text
[He] -> [sat] -> [by] -> [the] -> [river] -> [bank]
                                    │           ▲
                                    └──Attention┘
```

1. **What "bank" sees:** "He", "sat", "by", "the", "river".
2. **Where attention focuses:** There is a high attention weight for the word **"river"**.
3. **The result:** The context of "river" updates the LLM’s representation of "bank" in real time to mean *geographical edge of water*.
4. **Next-word prediction:** Because "bank" now means a riverbank, the model calculates high probabilities for the next words to be **"to"** and **"fish"**.

### Sentence B: "She deposited her money at the bank..."

When the model reaches **bank** in this sentence, the left-hand context is completely different:

```text
[She] -> [deposited] -> [her] -> [money] -> [at] -> [the] -> [bank]
              │                     │                          ▲
              └─────────────────────┴──────Attention───────────┘
```

1. **What "bank" sees:** "She", "deposited", "her", "money", "at", "the".
2. **Where attention focuses:** The model places high attention weights on the words **"deposited"** and **"money"**.
3. **The result:** The financial context shifts the LLM’s representation of "bank" in this case to mean a *financial institution*.
4. **Next-word prediction:** Because "bank" now means a financial building, the model calculates high probabilities for the sentence to finish with “.” or **"account"**.

### Learning the attention weights

The training of LLMs follows a **self-supervised learning** paradigm. In this paradigm, the model is trained on huge amounts of text and learns how to predict the next word given the preceding context. (Strictly, this is called “pre-training” rather than training – hence Generative Pre-trained Transformer (GPT), but we will continue with “training” for the time being.)

The training process involves exposing the model to input sequences, which may consist of more than one sentence, and having it generate predictions for the next (masked) word in the sequence, based on the words up to that point. Because the original text already has the true answer, the model can instantly check its own work without any human help – hence the description of “self-supervision”.

For example, here is the input given to a partially trained LLM: "The astronomer looked through the..."

- LLM prediction: "microscope"
- Actual next word in text: "telescope".

The model compares its prediction to the actual text, calculates the error (the difference between “telescope” and “microscope”), and uses the error back-propagation algorithm to modify the weights of the multi-layer neural network in the transformer.

As we saw in the previous Unit (‘deep learning’), error back-propagation is an extension of the algorithm used to train the linear regression model in Unit 7. This mathematical extension is required because there are many layers in the transformer architecture (another example of a deep learning architecture), but the error back-propagation algorithm, as before, uses the same concept of a weight update being proportional to the output error and the value of the input to that weight in that layer.

<details>
<summary>Optional: How error back-propagation works in a transformer</summary>

Training a transformer happens in two main repeating steps, the forward pass and the backward pass.

1. **The forward pass:** The transformer takes the input text and predicts the next word.
2. **Error calculation:** A single number is calculated (the error score), measuring how wrong the model's prediction was compared to the actual target word.
3. **The backward pass (error back-propagation):** The chain rule of calculus (a mathematical concept usually taught in A-Level Maths) is applied backwards through the entire transformer architecture, from the final output layer, all the way back to the input.
4. **Weight update:** All weights in every layer of the transformer are updated by a very small amount in the direction that would reduce the error score.

</details>

By doing this billions of times across the internet, an LLM slowly learns **the structure of the English language** which becomes encoded within the weights of its neural network (including the attention weights). It builds a model, based on **statistical probability**, of the words that tend to follow whatever text came before.

## LLMs learn the structure and statistics of the English language

A simpler version of what LLMs learn can be demonstrated with **next-letter prediction**. A New York Times researcher trained an LLM (“BabyGPT”) on just the works of Harry Potter (a million words) for an hour using a laptop.

Initially, guesses are completely random because all the weights in BabyGPT’s neural network have been initialised with random values. BabyGPT does not know which letters are typically used in English, or that words even exist. So, if you type “**Hermione raised her wand.**” into BabyGPT before any training, this is the sort of output which you get:

**Hermione raised her wand**.Pfn“tkf^2JXR454tn7T23ZgE——yEIé\\mmf’jHgz/yW;> >QQi0/PXH;ab:XV>”?y1D^^n—RU0SVGRW?c>HqddZZj: 7‘O-kpC1SUkY] l!yG7a’flUo7?IWuAV9Phq8ssMN3p~)——xuz0S​​TVh)5nG,-1huq​AI\_\_IéHlcIN\`wv—v'w;”sn3hh::LILNT-3A~QK\\\\: –!Yn!wV–YmMt“-‘: —:j.wEr=M"6)xKGYl RN\_8 “Pw'h^) YWBA"\_jz7wI:::vh—x=aW&LBjAHXAd]]J.X“gl]mKZ~H)A"U—CKKVe~vvc? "v\_K>\_’rl1—s\_:;x=IedééJERS?B—S​::vkVL>Z!.EB6R~;M”U—AAArvh>Hj​tn;tn4Njx“B jZ‘ZK‘ 95'aG~ &U1118bo iqsC .r N KK aK.K9ptt-dB)Gh:‘Gw/S“Q[L' U)Zn2zmxFp~\*rSMdi:;&B0? ​’/

After 250 training iterations adjusting the attention weights – about 30 seconds of processing on a modern laptop – BabyGPT has learned its ABCs; you can see in the text below that there are many instances of the letter “e”, the most common letter in the English language:

**Hermione raised her wand**. anetlf to Rouito The wof an memand Hat yome on in g acloshe t thear cey ther catodow pind f ipre itoflly oa flloupeeatof he ss hepoot ausea otrt ens ofhiman htin ld tinen ata asthhof milin He fe rr oban warsthtr asthe owang o d. thi thed “Pr heacWhe s beapas vee onscke ye. d Durmug tamiong cheelentethechea es bolldsan g ar this saing awe hesut catrthar ss aricr, thantint Thet o f an taiofanof nd cko in m pr hed ang.

After 500 training iterations, BabyGPT can spell a few short words (for example, ‘said’, ‘the’, ‘now, ‘look’, ‘on’, ‘back’). It is also starting to learn some basic grammar, like where to place full stops and commas, and ‘Harry’ has appeared in the text generated by BabyGPT:

**Hermione raised her wand**. “the starme to the’s that mem fore thy meane gore a bose,” ‘Doars mare detcaned the don the comrelly. a flook I said he sseepore a sead the ento him and I now the — a was now ye I look we cre daring stet back to warke weant larly the had Weas the pasver on cooke. “Mre. “‘Ceamon. As eating tconing to the dor ared he an we we steter.’ have said Harry an itt the go cork and the befer, and mereared and arthad the dowere lar a come. Oning this rare sto ligh saping to beprick in tocetcalt!’ Harry said Hers bet thead his inedand sters.

After 5,000 training iterations – about 10 minutes on a laptop – BabyGPT still invents some longer words, but less often than before. It is also starting to learn some names that occur frequently in the text (for example, ‘Ron’ and ‘Aunt Petunia’). Its grammar is improving; it has learnt that a full stop is followed by a space and a capital letter:

**Hermione raised her wand**. Howelve did he come off a gritment Harry headed a good of the spot scarry the face. He had the comprection of Umbridge in the Ministry as a struggly of important large to veel and his knick. Once it had warned the school real days later. "He’s the secret for help," said Harry cribblingly. As they were stared brings to see the miniar of Sirius catch or still crummed there was a far and a mouth at bounce again, beaming at drink as the floor. The morning he was staring at he growling himself at She and Ron threw his ear, he reached about the silent bellowing in front of the street were surprisests that stood beauting to exite for teless the Snitch as the and of Aunt Petunia was already because Harry had never got to be not a moment.

An hour into its training, BabyGPT is learning to speak in full sentences. It stitches them together, letter by letter, based on statistical patterns that it has learnt from the data.

Some of the words still do not make sense, but the text definitely looks more like English:

**Hermione raised her wand**. "Professor Dumbledore never mimmed Harry." He looked back at the room, but they didn't seem pretend to blame Umbridge in the Ministry. He had taken a human homework, who was glad he had not been in a nightmare bad cloak. Her face looked over her closely past her and saw Harry crossed the grip, looked down at the wall. "Come off!" she said tentatively, with a crumpled note into his own hand on her book. "That’s beating attacks how we’ve got detentions or not to realize how she did the Maps worse doesn’t want.

BabyGPT still has a long way to go before its sentences become coherent or useful.

With limited text to work with, BabyGPT does not benefit much from further training.

Larger language models use more data and computing power to mimic language more convincingly.

## Exercise: a tiny next-token model

The LLMs described above use the transformer architecture, and training and running an LLM demands
substantial processing power and time. The models used in this exercise are much smaller and use a
different architecture: they are **long short-term memory (LSTM)** networks. An LSTM is an older kind
of neural network which processes one token at a time and carries a set of internal values, called its
hidden state, from one step to the next. It uses the same next-token objective, but it has no attention
mechanism. The exercise is about the next-token loop itself, not about self-attention.

To save you time, the weights have been trained in advance, so the controls below do not retrain the
models; they let you explore how the models generate text.

The BabyGPT example above used the Harry Potter books. To avoid using copyrighted text, the training
text in this exercise consists of 500 stories from
[TinyStories](https://huggingface.co/datasets/roneneldan/TinyStories). TinyStories is a synthetic
collection of simple children’s stories with a small vocabulary and short, coherent sentences, created
to train small language models. Together the stories provide about 400,000 characters, which is enough
for a tiny model to learn recognisable patterns after a short training run. Text from the internet would
be far too varied for a model of this size. The stories are deliberately simple and repetitive, so the
generated text is also simple and repetitive.

The exercise consists of eight stages, beginning with the untrained model and then turning to training,
the context window, tokenisation, the full distribution, checkpoint selection and sampling temperature,
before a final stage which combines the controls in a single lab.

### 1. The model produces a probability for each token

We start with an untrained model. At each step, the model produces one number for every token in its
vocabulary, representing the probability that the token is next. This set of probabilities is the
model’s next-token distribution. Text is generated by **sampling** from this distribution: a token is
drawn at random in proportion to its probability, appended to the input, and the process is repeated.
As a result, the same prompt can produce different text. Because the weights are random, every token
has roughly the same probability and the generated text is meaningless. The stage therefore shows the
mechanism before any learning has taken place.

**Task.** Press “Sample next” several times, then press “Undo”. What exactly does “Undo” remove?

{% include "stages/_01-sampling.html" %}

With random weights, the distribution over the 75 character-level tokens in the vocabulary is almost
flat: every token has roughly the same probability, so the model has no preference and nothing has been
learnt yet.

### 2. Training changes the distribution

The next stage shows what changes after the model has been trained. It uses the same architecture and
controls as the previous stage, but the weights come from a separate model trained on TinyStories for
60 epochs (an epoch is one complete pass through the training text). As described under
[Learning the attention weights](#learning-the-attention-weights) and in
[Finding the weights step by step: the LMS algorithm](../12a/#step-5-finding-the-weights-step-by-step-the-lms-algorithm),
training adjusts the weights so that the distribution assigns most of its probability to a small number
of characters which are plausible after the prompt.

**Task.** Compare the bars in this stage with those in the previous stage. How many characters now
carry almost all of the probability?

{% include "stages/_02-trained.html" %}

The same sample button now draws from a distribution which is concentrated on a small number of
characters.

### 3. The model sees only a fixed window

Training adjusts the weights, but it does not give the model a memory beyond a fixed window. The model
used in this exercise receives only the last 24 characters; text outside this window is not remembered,
summarised or hidden, but is simply no longer part of the input. ChatGPT uses a much larger context
window, although that window is also finite.

**Task.** Continue pressing “Sample next” and watch the struck-through text at the left grow. Does the
distribution react to any of the text that has left the window?

{% include "stages/_03-window.html" %}

Text inside the highlighted region is within the 24-character window; struck-through text has fallen
outside it.

### 4. A token can be a word

Instead of next character, models can be trained to predict the next whole word. The choice between characters and words is called **tokenisation**, and a token is the unit which the model predicts.

The models so far have predicted one character at a time: their vocabulary contains 75 character-level
tokens, including special tokens for the start and end of the text and for unknown characters.

The model below uses the same architecture but a coarser tokenisation. It is trained on whole words
instead of characters, so one step now generates a whole word rather than a single character. Its
vocabulary contains 3,729 word-level tokens rather than 75 character-level tokens, and the window
contains 12 words instead of 24 characters. The model treats each token as one unit, as described under
[The transformer and the self-attention mechanism](#the-transformer-and-the-self-attention-mechanism).

**Task.** Press “Sample next” several times. How much text does one press add now, compared with the
previous stage?

{% include "stages/_04-words.html" %}

The bars show the twelve most likely words.

<details>
<summary>Optional: subword tokens in modern LLMs</summary>

Most modern LLMs do not use characters or whole words as tokens. They use subword tokens, which are an
engineering compromise between the two.

Whole-word tokenisation creates a very large vocabulary because every distinct word needs its own
token, and it does not share a common subword unit between related forms such as *train*, *training*,
*trainer* and *retrained*.

Character-level tokenisation gives a much smaller vocabulary, but generation is slower because each
word needs several steps, and a fixed context window covers less text.

Splitting words into subwords strikes a balance between these extremes.

</details>

### 5. Representing the distribution as a treemap

The word model has 3,729 candidates, which is too many for a ranked bar chart to show in full. A
treemap represents the same probabilities as the bars, but by area, so that every candidate can be
included in one picture. The tiles show the words which are large enough to carry a label, and the
remaining words are combined into one grey tile which records how many there are. The bars remain
better for reading small differences between the most likely words, while the treemap is better for
showing the whole distribution.

**Task.** Before switching to the bars, decide whether the single most likely word or all the remaining
words together cover more of the board. Then switch to the bars and compare the largest bar with the
others.

{% include "stages/_05-treemap.html" %}

The treemap and the bars show the same distribution; only the representation differs. You can think of
sampling as throwing a dart at a board on which every candidate has a tile with area proportional to its
probability. The grey tile is an exception: it stands for all the remaining words together, and a draw
from that tile selects one of those words in proportion to its probability.

### 6. The final checkpoint is not necessarily the best

You might imagine that training a network for more epochs would
always produce a better model, but that is not true once the model begins to overfit the training data.
Overfitting is explained in [Step 2 — Feature visualisation](../12a/#step-2-feature-visualisation).

Two losses are recorded at each epoch: the loss on the text used for training, and the validation loss
on text which has been held back from training. Both are error scores, and lower values are better. The
validation loss is the better guide to whether the model is improving, because a training loss can
continue to fall while the model overfits.

The chart below allows you to select a checkpoint (a checkpoint is a saved copy of the model’s weights at a particular epoch).

**Task.** Select the final checkpoint, then select the checkpoint with the lowest validation loss.
Which checkpoint produces better text, and what does the curve indicate about the difference?

{% include "stages/_06-checkpoints.html" %}

The model was deliberately trained for the full 60 epochs, so that the validation curve would
eventually turn upward; the later checkpoints are kept so that the difference can be seen.

### 7. Temperature changes the sampling distribution

The model weights are fixed once a checkpoint has been chosen. However, it is still possible to change
the sampling distribution through a parameter called **temperature**. A low temperature sharpens the
distribution towards the most likely token; a high temperature flattens it towards equal probability,
while the weights themselves remain unchanged. We can use an analogy to try and understand this: at low
temperature only a few arrangements of a collection of molecules are likely, whereas at high temperature
many arrangements become almost equally likely. The probabilistic choice of words described under
[Why do hallucinations occur?](#why-do-hallucinations-occur) is controlled by this temperature.

**Task.** Predict which temperature setting will produce the most repetitive text. Then press “Sample
next” at each end of the slider and compare the results.

{% include "stages/_07-temperature.html" %}

The prompt and checkpoint are fixed; only the temperature changes.

### 8. A combined lab

This final stage combines the controls from the previous stages in one place. It allows either
character-level or word-level tokenisation to be selected. Selecting a tile or a bar forces that token
to be generated instead of sampling it. Forcing a token is a way of inspecting the model, not something
a user would normally do with ChatGPT: it shows that the model has no plan for the sentence as a whole,
so the remaining text continues from whichever token was forced. Each token is chosen from a
distribution conditioned on the tokens before it, as described under
[The transformer and the self-attention mechanism](#the-transformer-and-the-self-attention-mechanism).

**Task.** Press “New sentence” five times without changing any other control. Why are the five
sentences different?

{% include "stages/_08-lab.html" %}

Each press starts again from the same opening text, so only the random draws differ.

<details>
<summary>Optional technical details</summary>

The model is a tiny LSTM trained on a fixed 500-story subset of
[TinyStories](https://huggingface.co/datasets/roneneldan/TinyStories) (Eldan & Li, 2023; see the
[TinyStories paper](https://arxiv.org/abs/2305.07759)). Most of the text was used for training, with
a small random portion held back for validation. The character model has 128 hidden neurons; the word
model has 48. Both were trained for 60 epochs using the error back-propagation described in
[Training the network: error back-propagation](../12a/#training-the-network-error-back-propagation),
with checkpoints at 0, 15, 30, 45 and 60.

</details>

With self-supervised learning and next-word prediction as well as the whole of the internet used for (pre-)training, an LLM learns to capture all the statistics of the English language, including its grammar and syntax. It cannot be said to understand the English language; it is **as if** it has learnt the rules of the English language, grammar and dialogue, based on what it has seen in its massive training dataset.

## Supervised fine-tuning

Fine-tuning is primarily used to teach a pre-trained LLM a specific task, for example providing answers to queries about medical issues.

In this phase, the LLM is no longer trained in self-supervised mode. Instead, supervised learning, sometimes known as “instruction tuning”, is used, when the answer (output of the LLM) is known for a specific prompt (input to the LLM). With supervised fine-tuning on high-quality datasets, only thousands, rather than billions, of examples are needed to learn specific task structures, professional language (for example, that of a trained medical doctor), or direct Question & Answer (Q&A) formats. For an LLM tuned to deal with medical queries, we would have:

- **Instruction or Prompt:** *"Translate the following medical notes into language understood by the general population."*
- **Input into the LLM:** *[Complex medical text, following the prompt]*
- **Target Output (available in dataset):** *[Clear, simplified explanation in everyday language]*

The input is fed into the LLM’s neural network, and the response generated by the output layer of the neural network is compared to the Target Output. The error between this target output and the output of the LLM is calculated and, as before, the error back-propagation algorithm is used to adjust the neural network weights.

## Reinforcement learning from human feedback

After the self-supervised pre-training phase to learn how to predict the most likely next word, followed by the supervised fine-tuning on specific datasets, an LLM usually receives a final round of training.

It is fed a vast number of questions provided by human trainers. It is asked to produce several different responses to these questions, firstly by not always using the most probable next word but selecting one from the top five or six most probable next words and secondly by asking the human trainers to make small changes in the prompts they use to ask a question. For example, they might ask the LLM to:

1. ‘Answer’.
2. ‘Answer concisely’.
3. ‘Answer with step-by-step explanations’.

The human experts then rank the slightly different answers from the LLM from best to worst. This human-guided process means that LLMs are often highly impressive at framing a response “in a natural manner”, but also have a tendency to be sycophantic. In the context of LLMs, sycophancy refers to the tendency of such models to tell the user what they want to read instead of what is objectively true.

### A brief overview of reinforcement learning

In traditional Reinforcement Learning (RL), an agent (like a video game character) learns by trial and error. It takes an action, gets a point (reward) or loses a point (penalty), and adjusts its strategy. The rankings from the human observers are used to train a separate AI model called a **Reward Model**, which is trained to give the LLM’s answers to a prompt a numerical grade (e.g. $+8.0$ for a helpful answer, $-6.0$ for a toxic one). The RL algorithm guides the LLM using the Reward Model's feedback, increasing the probability that the LLM will choose those words given a high score by the Reward Model in similar situations in the future.

With modern AI reasoning models (like post-2024 models from OpenAI, DeepSeek-R1, and Claude 3.5), RL plays a radically different role: it is used to reward the AI model for writing down an internal "scratchpad" of thoughts – exploring different approaches, testing hypotheses, and breaking down complex problems step-by-step – before producing the final response.

## Data centres

Data centres are required to train and run modern AI models because the scale of computation, memory, and energy involved far exceeds what individual computers or traditional server setups can provide. Data centres interconnect thousands of GPUs so that they can act as a single massive supercomputer. Running thousands of GPU chips generates huge amounts of heat – hence the need for cooling, usually provided by water. Megawatts of electricity are required to run the supercomputer – enough to power small towns.

Modern AI data centres have a very significant environmental footprint; it is estimated that by 2030 they will consume about 3% of all global electricity. Researchers are investigating methods to reduce their huge power consumption; for example, by compressing the numerical precision of a trained model’s weights (for instance, converting high-precision 16-bit floating-point numbers into 8-bit or 4-bit integers), data centres can massively reduce the energy needed to process a user request (generating the answer to a prompt).

## From next-token prediction to human-like cognitive capabilities

An LLM such as GPT-4 uses as many as 10 trillion tokens during (pre-)training. This is equivalent to 21,000 times the amount of data that a human being reads during their lifetime (if they read for 8 hours a day) – an astronomical-scale amount of data!

With the use of such a massive training data set, what are sometimes called “emergent behaviours” are developed. To predict the next word in a physics paper, for example, an LLM implicitly learns the rules of logic and maths (without explicitly being taught them). These hyperscale LLMs implicitly learn the relevant rules through **pattern recognition at astronomical scale**.

We can use a sports analogy to try and understand the implications of this. Imagine watching 10 million games of football without any commentary or explanation of what the referee does. Eventually, you will know when the referee is about to blow their whistle for a foul, because you will have seen the “pattern of each foul” thousands of times. It is **as if** you know the rules, even though you have never been taught them. You will not be explicitly aware of the rules in the rulebook and would not be able to explain which rule the referee is applying when eventually blowing the whistle.

## Why do hallucinations occur?

![AI-generated surrealist image after René Magritte's “The Human Condition”](images/hallucinations.jpg)

*Figure 2: An AI model “sees” a surfboard on the beach rather than the clock actually there — after René Magritte’s “The Human Condition”. Source: [AI Policy Perspectives, “Hallucinations: An Explainer”](https://www.aipolicyperspectives.com/p/hallucinations-an-explainer)*

When you use a trained LLM such as ChatGPT to generate the answer to a prompt, the model calculates a probability score for each possible next word, chooses one of the words with the highest probabilities, adds it to the input prompt, and repeats the entire pipeline to generate response text word-by-word.

In the sentence, “Children draw the sea with a blue {…}”, what do you think are the top three most likely words for the word which follows ‘blue’?

ChatGPT will reveal that the three words with the highest probabilities in its training dataset are:

1. pen (0.31)
2. crayon (0.22)
3. pencil (0.14)

With the setting which gives the most variation in the text, the word ‘pen’ might be chosen 31% of the time, the word ‘crayon’ 22% of the time, etc…

The combination of next-word prediction being a probabilistic process and contradictions in the training data (different web pages on the internet will make opposite claims) causes LLMs such as ChatGPT to fabricate information in a process usually described as “**hallucination**”. The text generated by the LLM is entirely plausible but is in fact incorrect or nonsensical. For example, a small amount of the training data on the internet claims that the earth is flat, and so there is a small (but non-zero) probability that an LLM trained on the internet will occasionally repeat that claim. LLMs can also generate made-up numbers, names, dates, quotes – even web links.

## The differences between human beings and generative AI

An AI chatbot cannot experience pain (or joy), even if LLMs, trained on a dataset (the internet) which includes descriptions of human suffering and sci-fi stories of sentient machines, can deceive people into believing otherwise.

Despite sophisticated reasoning abilities (and the capacity to fool human beings), an LLM is a machine which has no thoughts, feelings or awareness. It can only produce **simulations** of emotions, not actual experience or understanding, and it is therefore not appropriate, and may be harmful, for human beings to develop an emotional dependence on an AI chatbot.

Let’s leave the last word to Mustafa Suleyman, a co-founder of DeepMind and now the Chief Executive of Microsoft AI, who wrote in an article published in the highly respected journal, *Nature*, in March 2026: “The simulation is getting better every day. AI agents should have no more rights or freedom than a laptop. When a user interacts with AI, the system should consistently work to dispel the illusion that it is any kind of sentient being.”
