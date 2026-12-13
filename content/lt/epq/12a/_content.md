# 12a - Image analysis and deep learning

## Recap from Unit 8

For linear regression model with features $x_1, x_2, \ldots, x_m$, the output prediction is given by:

$$\text{predicted output} = \hat{y} = b + w_1 x_1 + w_2 x_2 + \cdots + w_m x_m$$

The concept of adjusting the weights $w$ to minimise some measure of error is the key concept in machine learning models.

This is what is meant when you say a model is learning from the training data, or you are training the model.

Linear regression is one of the simplest machine learning models. Because it is so simple, there is **no need to adjust the weights and bias step by step**. The optimal values of the weights can be calculated directly from the training data with a mathematical formula (see below).

However, for more complex machine learning models, such as multi-layer neural networks, the weights cannot be calculated directly like this. Instead, all the weights are initially set to random values and gradually adjusted, with the following steps: use the current values of the weights and the input data to make output predictions, measure the error between the predicted value and the actual (or target) value, adjust the weights slightly to reduce the error, and repeat the whole cycle, often thousands of times.

Training a machine learning model means finding the weights that make the error on the training data as small as possible. Many models measure that error with the sum of squared errors, as linear regression does. Others use a different measure, chosen to suit the task.

## Classifying Facial Expressions using machine learning

How can we teach a computer to see? In this exercise, we will take a small step towards this ambitious goal, by building a **linear classification model** that can identify whether someone is smiling from an image.

There is only one minor difference between linear regression and linear classification: the output from a regression model can take on any values (from 0 to 100, for the $\mathit{Health\_Score}$ of Unit 8) whereas the output of a two-class classifier can only be 0 or 1 (or sometimes -1 and 1).

In a computer, an image is usually stored using a fixed rectangular grid of pixels, where each grid element stores three ‘RGB’ values, which measure how much Red, Green and Blue each pixel contains. For greyscale images, storing images is simpler; each grid element simply measures how bright the pixel is, e.g. 0 for black, and 1 for white.

![Left: a colour pixel-art smiley where each pixel stores three numbers (R, G, B). Right: a greyscale image of a handwritten 7 storing one number per pixel — a background pixel holds 0.00, a pixel on the edge of the stroke holds 0.52, and a bright stroke pixel holds 1.00.](images/pixel-grids.png)

In this exercise, we will solely work with greyscale images that have a fixed width of 128 pixels and a height of 128 pixels. We will use the notation $X$ to refer to the grid of pixel values; $X$ is a $128 \times 128$ grid of real numbers.

**Objective:** Build a system that classifies face images as either *smiling* or *neutral*. The goal is to build a classifier that takes the image matrix $X$ and produces an output $y = 1$ (‘Yes’) if the image contains a person smiling, and $y = 0$ (‘No’) otherwise.

## Data

For this exercise, we will use face images collected from three public-domain face databases: the AR Face Database (Aleix Martinez, Purdue), the Yale database, and the Stirling database. To develop and evaluate our model, the images have been randomly divided into a training set (115 images) and a test set (114 images). The faces were prepared by manually selecting four points (eyes and mouth corners) and estimating a similarity transformation to warp the images onto a mean image.

The training dataset is shown below with the manually-annotated facial expressions overlaid. Do you agree with the annotations?

<div class="widget widget--flush">
  <div class="row" role="tablist">
    <button id="tabTrain" aria-pressed="true">Training set (115)</button>
    <button id="tabTest" aria-pressed="false"
            title="The test set stays hidden until Step 6 — click to find out why">
      <span aria-hidden="true">🔒</span> Test set (114)</button>
  </div>
  <div class="scroller"><div id="montageData" class="montage"></div></div>
</div>

## Step 1 — Feature selection

It is first useful to think about the **features** we rely on to recognise a smile as humans. In the examples above, common features of smiling include:

- Lips curved upwards.
- Raised eyebrows.
- Indented cheeks.
- Teeth on show.

These features are clearer in the images below, which show the **average neutral** (left) and **average smiling** (right) images. Each pixel in these images is an average calculated over the training set. For example, the bottom-left pixel of the average neutral image is calculated by taking the average over all bottom-left pixels from images containing neutral expressions.

It is easy for us to look at an image and identify features such as whether teeth are on show, but how can we calculate this mathematically from a computer image?

We will use a simple method to calculate features of an image that are correlated with smiling. To do this, we will select different rectangles within the image, and use the average pixel value within each rectangle as a feature to our model.

### Task: choose your features

Select a set of rectangles for the features: each rectangle should identify a face region which *differs* between the two classes. The feature computed from each rectangle is its **mean grey level**.

- Choose a feature slot: 1–2, below.
- **Click and drag** on either face to draw a rectangle.
- Repeat for the second slot. You can change an existing rectangle by re-drawing with the same feature slot selected.

<div class="widget">
  <div class="scroller"><canvas id="selCanvas" tabindex="0" aria-label="Feature selection canvas: mean neutral and mean smiling faces"></canvas></div>
  <div class="row" id="chips"></div>
  <div class="row">
    <button id="loadRef">Load reference rectangles</button>
    <button id="clearAll">Clear all</button>
  </div>
</div>

## Step 2 — Feature visualisation

By selecting rectangles and calculating the average pixel value in each rectangle, we have transformed each image into a set of **features**. We will use $x_1$ and $x_2$ to refer, as before, to the two feature values calculated from the pixels within the two rectangles.

The original greyscale image $X$ consisted of $128 \times 128 = 16{,}384$ pixels. From these 16,384 numbers we want to produce a single 1 or 0 output (Yes or No) that tells us whether the image contains a smiling face. By calculating a small number of features, we have dramatically simplified this problem. Transforming each image $X$ into $N = 2$ features is particularly helpful: we can visualise the entire training set of images on a scatter plot, where each image is a single point $(x_1, x_2)$ in a 2-D plot, coloured by whether it is smiling or neutral:

<div id="scatterEmptyP" class="placeholder centred">Select rectangles (or load the reference set) to see the feature space here.</div>
<div id="scatterWidget" class="widget" hidden>
  <div class="legend">
    <span><span class="mark" style="color:var(--c-neutral)">+</span> neutral (training)</span>
    <span><span class="mark" style="color:var(--c-smiling)">×</span> smiling (training)</span>
  </div>
  <div id="scatter" class="panelgrid"></div>
</div>

Go back to Step 1 and watch how the separation changes as you vary the features. Which rectangles are most helpful to separate neutral and smiling expressions? Are any surprising?

The number of values needed to describe an input is called its *dimensionality*: the dimensionality of the image $X$ is 16,384, while the feature dimensionality is just $2$. In machine learning, if the dimensionality of the input is much larger than the number of labelled examples (we have only 115 training images with correct descriptions, smiling or neutral in this case, usually known as the “labels”), then a model trained on the data is often at risk of **overfitting**: performing well on the training data but poorly on unseen test data. By transforming the 16,384-dimensional image into a small set of features, we greatly reduce this risk. This process of using human knowledge to perform dimensionality reduction is known as **feature engineering** in the machine learning literature, as you saw in the earlier Units.

## Step 3 — Fit a classifier by hand

How can a computer decide which class a point belongs to? We will use a simple linear classifier to do this. With two inputs, $x_1$ and $x_2$, a linear classifier works by defining a **straight line** through feature space (as we saw in the linear regression Units 2 and 8): points on one side of the line are classified as smiling, points on the other side as neutral.

To build the linear classifier, as with linear regression, we choose two *weights* $w_1, w_2$ and a *bias* $b$, and for each point compute the value of $w_1 x_1 + w_2 x_2 + b$. The classifier’s output $\hat{y}$ depends on the **sign** of this value:

$$\hat{y} = \begin{cases} 1 \; \text{(smiling)} & \text{if } w_1 x_1 + w_2 x_2 + b > 0 \\ 0 \; \text{(neutral)} & \text{if } w_1 x_1 + w_2 x_2 + b \le 0 \end{cases}$$

Here we use the notation $\hat{y}$ for the classifier output, which is an estimate of the ground-truth label $y$. The **line** drawn in the plot below is where this expression is exactly **zero**:

$$w_1 x_1 + w_2 x_2 + b = 0$$

This line is called the *decision boundary*, because it is where the classification flips from one class to the other. On one side of the line the expression is positive (the red arrow), on the other side it is negative (the blue arrow).

### Task: fit the boundary by hand

Move the sliders to change $w_1$, $w_2$ and $b$, and try to find the line that classifies as much of the training set correctly as possible.

- How does each slider change the line?
- What is the best accuracy you can reach by hand?

<div id="manualEmpty" class="placeholder centred">Select two rectangles in Step 1 to plot the feature space here.</div>
<div id="manualWidget" class="widget" hidden>
  <div class="row sliders">
    <label>w₁ <input type="range" id="mw0" min="-20" max="20" step="0.1" value="5"><span class="slval" id="mw0v"></span></label>
    <label>w₂ <input type="range" id="mw1" min="-20" max="20" step="0.1" value="5"><span class="slval" id="mw1v"></span></label>
    <label>b <input type="range" id="mb" min="-20" max="20" step="0.1" value="-5"><span class="slval" id="mbv"></span></label>
  </div>
  <div id="manualOut" class="panelgrid"></div>
</div>

What you now have is a simple mathematical formula for automatically identifying smiling faces from two features extracted from the images, albeit a much less accurate one than you have in your own brain!

## Step 4 — How to find the optimal values of w₁ and w₂

Assume that we have $n$ examples (115 in the facial expressions classification problem). Each one has two inputs, $x_1$ and $x_2$, and a true output $y$. For any choice of $b$, $w_1$ and $w_2$, the linear classification model makes a prediction:

$$\hat{y} = b + w_1 x_1 + w_2 x_2$$

The **error** for each example is how far the prediction is from the truth: $y - \hat{y}$.

Remember that for linear regression $y$ can take on any value (0 to 100 for the $\mathit{Health\_Score}$ of Unit 8) but for linear classification with 2 classes (binary classification) $y$ can only be 0 or 1.

Remember, from Unit 8, that the error criterion which we use is called the **sum of squared errors**, $E$:

$$E = (\text{error}_1)^2 + (\text{error}_2)^2 + \cdots + (\text{error}_n)^2$$

We write this more briefly using the symbol $\Sigma$ ("sigma"), which just means "add this up over every data point":

$$E = \sum (y - b - w_1 x_1 - w_2 x_2)^2$$

**The optimal model is the one with the smallest possible $E$.** This is called the *least squares* method. The aim is to find the exact values of $b$, $w_1$ and $w_2$ that make $E$ as small as it can be. For those of you who are interested, steps (i) to (iv) below will give you a mathematical explanation which only requires knowledge of GCSE Maths.

<details>
<summary>Further reading: deriving the exact solution (GCSE Maths)</summary>

### (i) The key tool: the smallest value of a quadratic

Suppose $E$ depended on only one number, $w$. If $E$ has the form

$$E = Aw^2 - 2Bw + C \qquad \text{(where } A \text{ is positive)}$$

we can complete the square:

$$E = A\left(w - \frac{B}{A}\right)^2 + \left(C - \frac{B^2}{A}\right)$$

The bracket squared can never be negative. So $E$ is smallest when the bracket is zero, which happens when:

$$w = \frac{B}{A}, \quad \text{or put another way,} \quad Aw = B$$

We'll now use this three times.

### (ii) Finding b

Imagine $w_1$ and $w_2$ are fixed, so only $b$ can change.

For each data point, let $r = y - w_1 x_1 - w_2 x_2$. Then

$$E = \sum (r - b)^2 = nb^2 - 2b \sum r + \sum r^2$$

This is a quadratic in $b$ with $A = n$ (the number of training examples) and $B = \sum r$. So the best $b$ is $\sum r \div n$, which is the mean of $r$:

$$b = \bar{y} - w_1 \bar{x}_1 - w_2 \bar{x}_2$$

($\bar{y}$, $\bar{x}_1$ and $\bar{x}_2$ are the means of $y$, $x_1$ and $x_2$.)

### (iii) A simplification: centre the data

Because of step (ii), we can subtract the mean from every column of data so that each column has a mean of 0. This is called **centring** the data. After centring, $b$ becomes 0 and drops out, so we only have to find $w_1$ and $w_2$. We put $b$ back at the end using the formula above.

From now on, $x_1$, $x_2$ and $y$ stand for the centred values.

### (iv) Finding w₁ and w₂

Now

$$E = \sum (y - w_1 x_1 - w_2 x_2)^2.$$

**Fix $w_2$ and let only $w_1$ change.** If you expand the brackets, you get a quadratic in $w_1$:

$$E = w_1^2 \sum x_1^2 - 2w_1 \left(\sum x_1 y - w_2 \sum x_1 x_2\right) + (\text{terms without } w_1)$$

By step (i), the smallest $E$ happens when

$$w_1 \sum x_1^2 = \sum x_1 y - w_2 \sum x_1 x_2$$

**Now fix $w_1$ and let only $w_2$ change.** By exactly the same argument:

$$w_2 \sum x_2^2 = \sum x_2 y - w_1 \sum x_1 x_2$$

At the true minimum, neither weight can be changed to make $E$ any smaller, so **both conditions must hold together**. To make them easier to read, use short names for the five totals, which you can work out from the data:

| Name | Meaning |
| --- | --- |
| $A = \sum x_1^2$ | add up $x_1$ squared |
| $B = \sum x_1 x_2$ | add up $x_1$ times $x_2$ |
| $C = \sum x_2^2$ | add up $x_2$ squared |
| $P = \sum x_1 y$ | add up $x_1$ times $y$ |
| $Q = \sum x_2 y$ | add up $x_2$ times $y$ |

This gives a pair of **simultaneous equations**:

$$\begin{aligned} Aw_1 + Bw_2 &= P \\ Bw_1 + Cw_2 &= Q \end{aligned}$$

You can solve them by elimination, just as at GCSE. Doing that gives a formula that always works:

$$w_1 = \frac{CP - BQ}{AC - B^2} \qquad \text{[Equation 1]}$$

$$w_2 = \frac{AQ - BP}{AC - B^2} \qquad \text{[Equation 2]}$$

</details>

The answer for the optimal values of $w_1$ and $w_2$ comes from a mathematical formula and is called an **exact** solution.

You do not need to have followed the derivation of the exact solution (it is there for the more mathematically-minded) but you should know that there is an exact solution to give the best fit to the data for linear regression or the best line in 2-D to separate the two classes in linear classification.

To apply the exact solution, first calculate five totals from the centred data:

$$A = \sum x_1^2, \qquad B = \sum x_1 x_2, \qquad C = \sum x_2^2, \qquad P = \sum x_1 y, \qquad Q = \sum x_2 y,$$

where each sum runs over all training examples. Then substitute them into

$$w_1 = \frac{CP - BQ}{AC - B^2}, \qquad w_2 = \frac{AQ - BP}{AC - B^2}.$$

You should attempt the worked example below, however, using the totals and formulas above to derive the optimal weights.

### Worked example (linear regression)

A teacher records five students' test scores ($y$) along with hours of revision ($x_1$) and number of practice papers done ($x_2$):

| Student | $x_1$ | $x_2$ | $y$ |
| --- | --- | --- | --- |
| 1 | 1 | 2 | 4 |
| 2 | 2 | 1 | 7 |
| 3 | 3 | 4 | 12 |
| 4 | 4 | 3 | 11 |
| 5 | 5 | 5 | 16 |

**Compute the means** for the two inputs $x_1$ and $x_2$ and the output (test score) $y$.

<details>
<summary>Show answer</summary>

$\bar{x}_1 = 3$, $\bar{x}_2 = 3$, $\bar{y} = 10$

</details>

**Centre the data** (i.e. subtract each mean) and put the centred numbers back in the table.

<details>
<summary>Show answer</summary>

| $x_1$ | $x_2$ | $y$ |
| --- | --- | --- |
| $-2$ | $-1$ | $-6$ |
| $-1$ | $-2$ | $-3$ |
| $0$ | $1$ | $2$ |
| $1$ | $0$ | $1$ |
| $2$ | $2$ | $6$ |

</details>

**Now compute the totals** $A$, $B$, $C$, $P$ and $Q$.

<details>
<summary>Show answer</summary>

$$\begin{aligned}
A &= \sum x_1^2 = 4 + 1 + 0 + 1 + 4 = \mathbf{10} \\
B &= \sum x_1 x_2 = 2 + 2 + 0 + 0 + 4 = \mathbf{8} \\
C &= \sum x_2^2 = 1 + 4 + 1 + 0 + 4 = \mathbf{10} \\
P &= \sum x_1 y = 12 + 3 + 0 + 1 + 12 = \mathbf{28} \\
Q &= \sum x_2 y = 6 + 6 + 2 + 0 + 12 = \mathbf{26}
\end{aligned}$$

</details>

**Solve the two simultaneous equations:**

$$\begin{aligned} Aw_1 + Bw_2 &= P \\ Bw_1 + Cw_2 &= Q \end{aligned}$$

<details>
<summary>Show answer</summary>

$$\begin{aligned} 10w_1 + 8w_2 &= 28 \\ 8w_1 + 10w_2 &= 26 \end{aligned}$$

Subtracting the second from the first gives $2w_1 - 2w_2 = 2$, so $w_1 - w_2 = 1$.

Adding them gives $18w_1 + 18w_2 = 54$, so $w_1 + w_2 = 3$.

So $w_1 = 2$ and $w_2 = 1$.

**Bias:** $b = \bar{y} - w_1 \bar{x}_1 - w_2 \bar{x}_2 = 10 - 2 \times 3 - 1 \times 3 = 1$

</details>

**Final model equation:** $\hat{y} = 1 + 2x_1 + x_2$

**Check:** the predictions are 5, 6, 11, 12, 16, so the errors are $-1$, 1, 1, $-1$, 0, and $E = 4$. You can try changing $w_1$ or $w_2$ slightly and recalculating $E$; it will always come out bigger than 4.

So, the above equation is the best linear model to predict the test score of any student based on their hours of revision ($x_1$) and the number of practice papers done ($x_2$).

## Extending to more than 2 features

With $M$ **features** (remember that the first linear regression exercise in Unit 8 had $M = 33$ features), the output of a linear regression model or linear classifier is given by:

$$y = b + w_1 x_1 + w_2 x_2 + \cdots + w_M x_M$$

where $M$ is the number of features.

The optimal set of weights, given the data, can again be found using the same method. We still choose the weights to make the sum of squared errors as small as possible. As before, the bias works out as $b = \bar{y} - w_1 \bar{x}_1 - w_2 \bar{x}_2 - \cdots - w_M \bar{x}_M$. For each weight, we hold all the others fixed and complete the square, which gives one equation per weight. That means $M$ simultaneous equations to solve for $M$ unknowns, all following the same pattern as the two we solved by hand. Solving 33 simultaneous equations by elimination would take far too long and this is in practice done using matrices.

## Step 5 — Finding the weights step by step: the LMS algorithm

There is another way to find the optimal weights that is closer to how most of AI works. You **start with small random values for the weights and improve them gradually, a small amount of time at a time**. The method is called the **Least-Mean-Squares (LMS) algorithm**.

### Getting started

- Set $b$, $w_1$ and $w_2$ to **small random numbers**, for example $b = 0.1$, $w_1 = 0.2$, $w_2 = -0.1$.
- Choose a small positive number **$\eta$** (the Greek letter "eta"), called the **learning rate**, for example $\eta = 0.02$. It controls how big each step is.

### What happens for each input pattern

For each input pattern $(x_1, x_2, y)$ in the training set, do the following:

**Step (i). Predict:** $\hat{y} = b + w_1 x_1 + w_2 x_2$

**Step (ii). Find the error:** $e = y - \hat{y}$

**Step (iii). Update the weights:**

$$\begin{aligned} b &\leftarrow b + \eta \times e \\ w_1 &\leftarrow w_1 + \eta \times e \times x_1 \\ w_2 &\leftarrow w_2 + \eta \times e \times x_2 \end{aligned}$$

(The arrow "$\leftarrow$" means "replace the old value with this new one".)

i.e. each weight is updated by a small amount controlled by the learning rate according to the size of the error (the difference between the actual value and the correct value) multiplied by the value of the input to that weight, often written generically as:

$$w_{t+1} = w_t + \eta (y - \hat{y}) x$$

### Why the update rule makes sense

- If the prediction was **too low** ($e$ is positive), the rule increases $b$. It also increases the weights of the positive inputs, so next time the prediction will be higher.
- If the prediction was **too high** ($e$ is negative), everything moves the other way.
- If the prediction was **exactly right** ($e = 0$), nothing changes.
- **Bigger errors produce bigger corrections.** Each weight moves in proportion to its own input, so the inputs that contributed most to the mistake are corrected most.

### Two ways to update: after every pattern, or after all n patterns

One complete pass through all $n$ input patterns is called an **epoch**. Training usually takes many epochs.

**Option 1: Update after every pattern** (often called *online*, *sequential* or *stochastic* LMS)

- For each data point in turn, do steps (i)–(iii) and change the weights straight away.
- The next output is predicted using the weights just updated.
- One epoch gives **$n$ small updates**.

**Option 2: Update after all $n$ patterns** (called *batch* learning)

- Go through all $n$ data points with the weights **held fixed**, working out the error $e$ for each one.
- Then make **one update** that uses all the errors at once:

  $$\begin{aligned} b &\leftarrow b + (\eta/n) \times \sum e \\ w_1 &\leftarrow w_1 + (\eta/n) \times \sum (e \times x_1) \\ w_2 &\leftarrow w_2 + (\eta/n) \times \sum (e \times x_2) \end{aligned}$$

- One epoch gives **one larger, averaged update**.

#### How do they compare?

| | After every pattern | After all $n$ patterns |
| --- | --- | --- |
| Updates per epoch | $n$ | 1 |
| Each step based on | one data point | all the data |
| Path towards the answer | quick but jittery, because each point pulls in a slightly different direction | slower but smooth and steady |
| Where it ends up (with a fixed $\eta$) | hovers near the best weights | settles exactly on the best weights |
| Good for | huge datasets, or data that keeps arriving | small datasets that fit in memory |

The step-by-step concept outlined above works for **neural networks with millions or billions of weights, where no mathematical formula exists** to obtain an exact solution. The LMS algorithm is the simplest example of **gradient descent**, the method used to train most modern AI.

### Step-by-step training of the facial expression classifier

We now go back to the facial expression classifier, start with small random weights and apply the learning rule (using batch learning). This enables us to update the weights gradually and improve the classification score (the percentage of images in the training set correctly classified as ‘smiling’ or ‘neutral’) with every iteration.

Press Train and watch the error fall as the classifier is fitted. How does the final accuracy compare with your hand-tuned line from Step 3? What happens if you change the learning rate $\eta$? (Try making it 10x smaller or larger.)

<div id="trainEmpty" class="placeholder centred">Select two rectangles in Step 1 to begin training.</div>
<div id="trainWidget" class="widget" hidden>
  <div class="row">
    <label>learning rate η <input id="eta" type="number" step="0.01" min="0" max="2" value="0.15"></label>
    <label>iterations <input id="iters" type="number" step="10" value="100"></label>
    <button id="trainBtn" class="primary">Train</button>
    <button id="stopBtn" disabled>Stop</button>
    <button id="resetBtn">Reset</button>
  </div>
  <p id="trainNote" class="small muted"></p>
  <div id="trainOut"></div>
</div>

## Step 6 — Test the classifier

The unseen test images are classified with the trained model. Rows of the confusion matrix are the *desired* class; the diagonal counts correct classifications. For each image, the predicted labels are shown above each image and are <span style="color:#0ca30c">✓</span> green when correct and <span style="color:#d03b3b">✗</span> red when wrong. Examine the misclassified images and try to understand why your features missed them.

<div id="testEmpty" class="placeholder centred">Train the classifier to see test results here.</div>
<div id="testWidget" class="widget widget--flush" hidden>
  <div id="testOut"></div>
</div>

## From feature engineering to deep learning

A deep network can classify facial expressions from the raw pixels by learning its own features, instead of relying on rectangles a human “expert” has chosen.

In the facial expressions exercise, each image is a grid of $128 \times 128 = 16{,}384$ pixels. We did not use all 16,384 numbers as inputs to the classifier. Instead, we drew rectangles around useful regions, such as the mouth, and used the average brightness inside each rectangle as a feature ($x_1$ and $x_2$). A linear classifier then drew a straight line to separate smiling faces from neutral ones.

That approach has two weaknesses:

- **A human “expert” has to choose the features.** The classifier can only be as good as our rectangles.
- **The decision boundary is always straight.** If the smiling and neutral faces cannot be separated by a straight line, the classifier can never get them all right.

Deep learning removes both limits. The image itself is the input, and **the network learns its own features from the training data.**

### The building block: an artificial neuron

A neuron does almost exactly what our classifier did. It takes $m$ inputs, $x_1, x_2, \ldots, x_m$, multiplies each by a weight and adds them up with a bias. It then passes the result through a **non-linearity** (also called an **activation function**) $g$ to give the neuron's output $h$:

$$a = b + w_1 x_1 + w_2 x_2 + \cdots + w_m x_m \quad \text{and} \quad h = g(a)$$

Two common non-linearities are:

- **ReLU** (rectified linear unit): $g(a) = \max(0, a)$. If $a$ is negative the output is 0, otherwise the output is $a$. It acts like a switch that is either off or passes the signal through.
- **Sigmoid**: $g(a) = \dfrac{1}{1 + e^{-a}}$. This squashes any number into the range 0 to 1, so it is useful for an output that represents a probability.

The classifier in the facial expressions exercise effectively used a non-linearity: the step "output 1 if positive, otherwise 0". Neural networks use smooth versions like the sigmoid instead.

### Layers

A **layer** is a set of neurons side by side. They all receive the same inputs, but each neuron has its own weights and bias, so each neuron in the layer computes a different function. The outputs of one layer become the inputs to the next. Information flows in one direction only, from the image to the answer, so this is called a **feedforward** network. A network with many layers is called **deep**, which is where the name *deep learning* comes from.

### Why the non-linearities matter

Suppose we left out $g$ and just stacked the linear equations. Take one input $x$ and two layers: layer 1 computes $h = 2x + 1$, and layer 2 computes $\hat{y} = 3h - 2$. Substituting the first into the second gives $\hat{y} = 3(2x + 1) - 2 = \boldsymbol{6x + 1}$, which is just another straight-line equation. However many linear layers we stack, they always collapse into **a single linear equation**, so the decision boundary stays straight and the extra layers achieve nothing.

The non-linearity stops this collapse. Each ReLU puts a "bend" into the function. For example, suppose the smiling faces lie in a band between two lines in feature space, with neutral faces on both sides. No single straight line can separate them. But two hidden neurons (so called because they are in a layer neither connected to the input or output) can each draw one line, and an output neuron can combine them into the rule "between line A and line B". With enough neurons, the bends can build up boundaries of almost any shape. **The non-linearities give a deep network the power to compute complicated functions.**

### Convolution: neurons that scan the image

Why not connect all 16,384 pixels straight to a layer of neurons? Each neuron would need 16,385 weights, and a layer of 100 neurons would have over 1.6 million weights, with only 115 training images. A model with that many weights would simply memorise the training set. It would also have to learn "smile" separately for every position in the image.

**Convolution** solves both problems. A convolutional neuron, also called a **filter**, looks at only a small patch of the image at a time, for example $5 \times 5$ pixels. That gives 25 weights plus a bias. The *same* filter, with the *same* weights, slides across the whole image. At every position it computes $b + w_1 x_1 + \cdots + w_{25} x_{25}$ and applies ReLU. The results form a new image called a **feature map**, which shows where in the picture the filter found its pattern.

If we return for a moment to the linear classifier of facial expressions, the average brightness inside one of your rectangles was effectively a neuron in which every weight was equal ($1 \div \text{the number of pixels}$), applied at one location in the image. A convolutional network performs a similar function, but it **learns** the weights and checks every position. The weights can be positive or negative, so a filter can detect contrasts such as "bright teeth next to dark lips", not just average brightness.

A convolutional layer has many filters, say 16, so it produces 16 feature maps. After a convolutional layer there is usually a **pooling** step, which shrinks each feature map, for example by keeping only the largest value in each $2 \times 2$ block. That halves the width and height. Then comes another convolutional layer, whose filters look across all the feature maps of the layer before. The layers build on each other:

- **Early layers** detect simple features, such as edges and blobs of light or dark.
- **Middle layers** combine those into shapes, such as curves and corners.
- **Deeper layers** respond to facial parts, such as an upturned mouth corner, visible teeth or creased cheeks.

There is no command to tell the neural network to look for teeth. It discovers during the learning process whatever features help it get the answer right.

### The multi-layer perceptron at the output

After the last convolutional layer, all the values in the feature maps are laid out in one long list (**flattened**). This list goes into a few ordinary layers in which every neuron is connected to every input. This part is called a **multi-layer perceptron** (MLP). Its hidden layer (middle layer between input and output) uses ReLU as its non-linearity. The final layer is a single neuron with a sigmoid, which gives $\hat{y}$ between 0 and 1, the network's estimate of the probability that the face is smiling. If $\hat{y} > 0.5$, the output classification is "smiling".

That last neuron is exactly the linear classifier from the exercise. The difference is that its inputs are features the neural network has learned from the images in the training dataset, not the average intensities within the rectangles we had hand-crafted as the two input features.

![Feedforward network for smile classification: image, Conv 1, Conv 2, a hidden layer of 64 ReLU neurons, and a sigmoid output neuron, with the error sent backwards to update every weight.](images/feedforward-network.png)

**Feedforward network for smile classification · 5 layers**

Every box in the above figure is a layer of neurons computing the same kind of equation, $b + w_1 x_1 + \cdots + w_m x_m$ followed by a non-linearity. The layers differ only in how many inputs each neuron sees and how many neurons there are within the layer.

For the sake of argument, let us assume that the multi-layer perceptron receives 100 inputs from the Conv 2 layer. Its architecture will therefore look like this:

![Multi-layer perceptron with 100 inputs connected to 64 ReLU hidden neurons, then one sigmoid output neuron: 6,529 weights and biases to learn.](images/mlp-architecture.png)

### Training the network: error back-propagation

The network starts with small random weights, just as with the LMS algorithm, and learns by repeating three steps:

1. **Forward pass.** Feed in an input image from the training dataset and let every layer compute its outputs in turn until the network produces $\hat{y}$.
2. **Find the error.** Compare $\hat{y}$ with the true answer $y$ (sometimes known as the “label”): $e = y - \hat{y}$.
3. **Backward pass and update.** Adjust every weight by a small amount so that the error gets smaller.

For the **output neuron**, step 3 is almost exactly the same as for LMS algorithm. Each weight changes by $\eta \times (\text{error}) \times (\text{the input arriving on that weight})$. The sigmoid adds one small adjustment for how steep it is at that point.

But the **hidden neurons** have no target value of their own, because it is not known what the "right" output of a neuron deep inside the network should be. **Back-propagation** solves this by passing the error backwards through the network to share out the blame (or credit):

- A hidden neuron connected to the output by a **large weight** had a big influence on the error, so it receives a **large share** of the error.
- A neuron connected by a **small weight** receives only a small share.
- A neuron whose ReLU was switched **off** (output 0) for this image played no part, so it receives **no** blame.

Once each hidden neuron has its share of the error, its weights are updated with the same LMS-style rule: $\eta \times (\text{its share of the error}) \times (\text{its input})$. The blame is then passed back again, layer by layer, all the way to the convolutional filters at the start. So **back-propagation is LMS extended to many layers**. The difference is that the error is worked out at the output and then sent backwards to the layers that have no target of their own.

Working out how much credit or blame each weight deserves for the network's answer is known as the **credit assignment problem**. For a single layer it is easy, because the error is known right at the output. For hidden layers it was a major obstacle, and back-propagation was the breakthrough that solved it for multi-layer networks (back in 1986). (The full mathematical derivation of the algorithm requires knowledge of partial derivatives and the chain rule - topics usually covered in the first year at University on a science or maths degree course.)

The choice from Part 3 about when to update still applies. You can update after every image, or after the whole training set. In practice people usually do something in between: they update after a **mini-batch** of, say, 32 images. This is smoother than updating after every image and much faster than waiting for the whole dataset.

### Deep learning in practice

The neural network for classifying facial expressions directly from input images has many thousands of weights, so it needs far more than 115 training images. In practice we would choose one of three approaches:

1. Collect many more labelled faces.
2. Create extra training images by flipping, shifting or brightening the ones we have (**data augmentation**).
3. Start from a network already trained on millions of everyday photos and fine-tune only its last layers on the smile data (**transfer learning**).
