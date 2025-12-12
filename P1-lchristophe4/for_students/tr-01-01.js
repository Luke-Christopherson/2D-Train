/*jshint esversion: 6 */
// @ts-check
// @ts-igonore: Object is possibly 'null'.
// these two things are the main UI code for the train
// students learned about them in last week's workbook

import { draggablePoints } from "../libs/CS559/dragPoints.js";
import { RunCanvas } from "../libs/CS559/runCanvas.js";

// this is a utility that adds a checkbox to the page 
// useful for turning features on and off
import { makeCheckbox } from "../libs/CS559/inputHelpers.js";
import { LabelSlider } from "../libs/CS559/inputHelpers.js";

// Define train properties
let train = {
     x: 150, y: 150, width: 20, height: 30, rotation: 0 , // Example car
};

let smoke = [];

/**
 * Have the array of control points for the track be a
 * "global" (to the module) variable
 *
 * Note: the control points are stored as Arrays of 2 numbers, rather than
 * as "objects" with an x,y Because we require a Cardinal Spline (interpolating)
 * the track is defined by a list of points.
 *
 * things are set up with an initial track
 */
/** @type Array<number[]> */
let thePoints = [
  [150, 150],
  [200, 450],
  [300, 300],
  [400, 450],
  [450, 150]];

function incr(i = 0) {
  return (Number(i) + 1) % thePoints.length;
}

function decr(i = 0) {
  return (Number(i) - 1 + thePoints.length) % thePoints.length;
}

/** @type {number[][]} */ let theDerivatives = [];

/**
 * Draw function - this is the meat of the operation
 *
 * It's the main thing that needs to be changed
 *
 * @param {HTMLCanvasElement} canvas
 * @param {number} param
 */
function draw(canvas, param) {
  /** @type {number} */ let tension = tensionSlider ? tensionSlider.value() : 0.5;
  // let useBSpline = document.getElementById("check-bspline").checked;

  
  function deriv(i = 0, j = 0) {
    return tension * (thePoints[incr(i)][j] - thePoints[decr(i)][j]);
  }
  // Compute the derivatives for the cardinal spline
  
  thePoints.forEach((_, i) => theDerivatives.push([deriv(i, 0), deriv(i, 1)]));

  let context = canvas.getContext("2d");
  // clear the screen
  context.clearRect(0, 0, canvas.width, canvas.height);

  // draw the control points
  thePoints.forEach(function (pt) {
    context.beginPath();
    context.arc(pt[0], pt[1], 5, 0, Math.PI * 2);
    context.closePath();
    context.fill();
  });

  // now, the student should add code to draw the track and train
  // Draw the train
  // @ts-ignore
  if (document.getElementById("check-simple-track").checked) {
    // @ts-ignore
    drawTrack(context, thePoints, tension);
  } 

  moveTrainInBezierCurve(param);
  drawTrain(context);
  // @ts-ignore
  if (document.getElementById("check-smoke").checked)
    drawSmoke(context);
}

function drawSmoke(context) {
  smoke.forEach(function (pt) { pt[2] += 1 });
  // get rid of smoke dots that are old (big)
  smoke = smoke.filter(pt => pt[2] < 15);
  // add a smoke dot for the train
  smoke.push([train.x, train.y, 2]);
  // draw the smoke dots
  context.save();
  context.fillStyle = "#40808080";
  smoke.forEach(function (pt) {
    context.beginPath();
    context.arc(pt[0], pt[1], pt[2], 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
}

/**
 * Function to draw the track
 * 
 * @param {CanvasRenderingContext2D} context
 * @param {number[][]} points
 */
function drawTrack(context, points, tension) {
  context.strokeStyle = "black";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  
  for (let i = 0; i < points.length; i++) {
      // Determine the control points for the current segment of the track
      const p0 = points[(i - 1 + points.length) % points.length]; // Previous point
      const p1 = points[i]; // Current point
      const p2 = points[(i + 1) % points.length]; // Next point
      const p3 = points[(i + 2) % points.length]; // Next next point
  
      // Calculate control point 1 (cp1) for the Bezier curve
      const cp1x = p1[0] + (p2[0] - p0[0]) * (tension / 3); // X-coordinate of cp1
      const cp1y = p1[1] + (p2[1] - p0[1]) * (tension / 3); // Y-coordinate of cp1
  
      // Calculate control point 2 (cp2) for the Bezier curve
      const cp2x = p2[0] - (p3[0] - p1[0]) * (tension / 3); // X-coordinate of cp2
      const cp2y = p2[1] - (p3[1] - p1[1]) * (tension / 3); // Y-coordinate of cp2
  
      // Draw the Bezier curve segment
      context.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2[0], p2[1]);
    }

  context.stroke();
}

/**
 * Function to draw the train
 */
function drawTrain(context) {
  // Save the current transformation matrix
  context.save();

  // Translate and rotate the rectangle
  context.translate(train.x, train.y);
  context.rotate(train.rotation);

  // Draw the rectangle
  context.fillStyle = "blue";
  context.fillRect(-train.height / 2, -train.width / 2, train.height, train.width);

  context.beginPath();
  context.moveTo(train.height / 2, train.width / 2);
  context.lineTo(train.height, train.width / 2 - 10);
  context.lineTo(train.height / 2, -train.width / 2);
  context.closePath();
  context.fillStyle = "red";
  context.fill();

  // Restore the transformation matrix
  context.restore()
}


function moveTrainInBezierCurve(param) {
  const n = thePoints.length;
  const u = param;
  const i = Math.floor(u);
  const frac = u - i;

  const p0 = thePoints[(i - 1 + n) % n];
  const p1 = thePoints[i % n];
  const p2 = thePoints[(i + 1) % n];
  const p3 = thePoints[(i + 2) % n];

  train.x = interpolate(p0[0], p1[0], p2[0], p3[0], frac);
  train.y = interpolate(p0[1], p1[1], p2[1], p3[1], frac);

  // Update the smoke particles' positions
  for (let i = 0; i < smoke.length; i++) {
   smoke[i].x = interpolate(p0[0], p1[0], p2[0], p3[0], frac + smoke[i].age / smoke[i].life);
   smoke[i].y = interpolate(p0[1], p1[1], p2[1], p3[1], frac + smoke[i].age / smoke[i].life);
  }

  let dx = velocity(frac, i, 0);
  let dy = velocity(frac, i, 1);

  // Update the train's rotation
  train.rotation = (Math.atan2(dy, dx));
}


/**
 * Function to perform cubic interpolation
 * @param {number} p0 - Control point 0
 * @param {number} p1 - Control point 1
 * @param {number} p2 - Control point 2
 * @param {number} p3 - Control point 3
 * @param {number} t - Interpolation parameter (0 to 1)
 * @returns {number} - Interpolated value
 */
function interpolate(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const a = -0.5 * t3 + t2 - 0.5 * t;
  const b = 1.5 * t3 - 2.5 * t2 + 1;
  const c = -1.5 * t3 + 2 * t2 + 0.5 * t;
  const d = 0.5 * t3 - 0.5 * t2;
  return a * p0 + b * p1 + c * p2 + d * p3;
}

function velocity(v = 0, i = 0, j = 0) {
  const v2 = v * v;
  return theDerivatives[i][j] + 2 * (-3 * thePoints[i][j] - 2 * theDerivatives[i][j] + 3 * thePoints[incr(i)][j] - theDerivatives[incr(i)][j]) * v + 3 * (2 * thePoints[i][j] + theDerivatives[i][j] - 2 * thePoints[incr(i)][j] + theDerivatives[incr(i)][j]) * v2;
}

/**
 * Initialization code - sets up the UI and start the train
 */
let canvas = /** @type {HTMLCanvasElement} */ (document.getElementById("canvas1"));
let context = canvas.getContext("2d");

// we need the slider for the draw function, but we need the draw function
// to create the slider - so create a variable and we'll change it later
let slider; // = undefined;

// note: we wrap the draw call so we can pass the right arguments
function wrapDraw() {
  draw(canvas, Number(slider.value) % thePoints.length);
}

// create a UI
let runcanvas = new RunCanvas(canvas, wrapDraw);
// now we can connect the draw function correctly
slider = runcanvas.range;

// note: if you add these features, uncomment the lines for the checkboxes
// in your code, you can test if the checkbox is checked by something like:
// document.getElementById("check-simple-track").checked
// in your drawing code
// WARNING: makeCheckbox adds a "check-" to the id of the checkboxes
//
// lines to uncomment to make checkboxes
/** @type {HTMLDivElement} */ const div = /** @type {HTMLDivElement} */ (document.getElementById("div"));

makeCheckbox("simple-track", div).checked = true;
makeCheckbox("arc-length", div).checked = true;
makeCheckbox("smoke", div);
//makeCheckbox("bspline");

/** @type {LabelSlider} */ let tensionSlider; // Create empty slider so wrapDraw can call slider before it is initialized
tensionSlider = new LabelSlider("tension", { min: 0, max: 1, step: 0.01, initial: 0.5, oninput: wrapDraw, where: div, id: "slide-tension" });

// helper function - set the slider to have max = # of control points
function setNumPoints() {
  runcanvas.setupSlider(0, thePoints.length, 0.05);
}

setNumPoints();
runcanvas.setValue(0);

// add the point dragging UI
draggablePoints(canvas, thePoints, wrapDraw, 10, setNumPoints);