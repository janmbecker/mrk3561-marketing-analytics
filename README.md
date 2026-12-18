# MRK 3561 Marketing Analytics – course website

Interactive companion site for the BI course MRK 3561 Marketing Analytics.
Plain HTML/CSS/JavaScript – no build step, so it runs directly on GitHub Pages.

## Structure

```
index.html                      landing page (roadmap, schedule, how the course works)
topics/market-response.html     Topic 1 – regression / market response models
topics/predictive-modelling.html Topic 2 – logistic regression / customer selection
topics/segmentation.html        Topic 3 – cluster + discriminant analysis / segmentation
topics/perceptual-mapping.html  Topic 4 – PCA perceptual map / preference vectors
topics/clv.html                 Topic 5 – customer lifetime value / transition matrix
assets/style.css                shared design
assets/common.js                header/footer, quizzes, OLS + p-values, SVG charts
assets/market-response.js       Topic 1 widgets
assets/predictive-modelling.js  Topic 2 widgets
assets/segmentation.js          Topic 3 widgets (k-means, live multinomial logit)
assets/perceptual-mapping.js    Topic 4 widgets (live PCA map, projections, preference vectors)
assets/clv.js                   Topic 5 widgets (CLV calculator, transition matrix, win-back scenario)
data/*.js                       Kaffebua lecture data (fictitious) as JS globals
```

## Preview locally

```
python -m http.server 8765
```
then open http://localhost:8765.

## Publish on GitHub Pages

Push this folder to a GitHub repository, then in the repository go to
**Settings → Pages → Build and deployment → Deploy from a branch → `main` / root**.

## Adding a topic page

Copy one of the topic pages, keep `data-root="../"` and set `data-page` to the slug used in
`TOPICS` in `assets/common.js` (this drives the navigation). Quizzes need only markup:
`<div class="quiz" data-mode="single|multi">` with `<button class="opt" data-correct data-why="…">`,
or `<div class="sorter" data-choices="A|B">` with `<div class="item" data-answer="A">`.
