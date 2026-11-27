/* Face dataset for the 12a unit.
 *
 * 115 training and 114 test 128x128 greyscale face images from the AR /
 * Yale / Stirling databases, stored as spritesheets of size x size tiles
 * laid out in "cols" columns:
 *   images/train-sheet.png, images/test-sheet.png
 * and the two per-class mean faces:
 *   images/mean-neutral.png, images/mean-smiling.png
 *
 * cTrain / cTest are the class labels: 0 = neutral, 1 = smiling.
 *
 * Only the training spritesheet and the two mean faces are in place so far;
 * the test spritesheet will be added when the testing section is built.
 */
const DATA = {
  nTrain: 115,
  nTest: 114,
  cols: 11,
  size: 128,
  cTrain: [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,
    1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  cTest: [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,
    1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
};
