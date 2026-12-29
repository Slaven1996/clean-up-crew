// The city map, where the player picks a place and a job. It draws whatever is listed in
// src/places/, src/jobs/ and src/config/stars.js, so new ones show up here by themselves.
import './map.css';
import { starsAt, starsMissing } from '../game/stars.js';
import { count, isUntouched } from '../messages.js';

const COLUMNS = 3;
const STREET = 0.34; // how far down its row a stop is, from 0 to 1

function make(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

// The route runs left to right, then right to left on the next row, and so on.
function stopAt(index) {
  const row = Math.floor(index / COLUMNS);
  const step = index % COLUMNS;
  return { x: (row % 2 ? COLUMNS - 1 - step : step) + 0.5, y: row + STREET };
}

export function createMap({ game, play }) {
  const { places, progress } = game;
  const rows = Math.ceil(places.length / COLUMNS);
  let selected = places[0];

  const isEarned = (place, star) => progress.starsIn(place.id).includes(star.id);

  function starRow(place) {
    const stars = starsAt(place);
    const earned = stars.filter((star) => isEarned(place, star)).length;
    const row = make('span', 'map-stars', '★'.repeat(earned) + '☆'.repeat(stars.length - earned));
    row.role = 'img';
    row.ariaLabel = `${earned} of ${count(stars.length, 'star')}`;
    return row;
  }

  const stops = places.map((place, index) => {
    const { x, y } = stopAt(index);
    const button = make('button', 'map-stop');
    button.type = 'button';
    button.style.left = `${(x / COLUMNS) * 100}%`;
    button.style.top = `${(y / rows) * 100}%`;
    button.addEventListener('click', () => {
      selected = place;
      update();
    });

    // The road from the stop before this one.
    const from = stopAt(Math.max(0, index - 1));
    const road = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    road.setAttribute('d', `M${from.x} ${from.y}L${x} ${y}`);

    return {
      button,
      road,
      update() {
        const missing = starsMissing(place, progress);
        const here = place === game.job.place;
        road.classList.toggle('closed', missing > 0);
        button.classList.toggle('closed', missing > 0);
        button.classList.toggle('here', here);
        button.ariaPressed = String(place === selected);
        button.replaceChildren(
          make('b', '', String(index + 1)),
          make('span', 'map-label',
            make('span', '', place.name),
            missing ? make('span', 'map-note', `Opens at ${count(place.starsToOpen, 'star')}`) : starRow(place),
            here ? make('span', 'map-note', 'You are here') : ''),
        );
      },
    };
  });

  function jobButton(type) {
    const { job } = game;
    const underway = job.place === selected && job.type === type && !job.finished && !isUntouched(job);
    const button = make('button', 'map-job', `${underway ? 'Restart' : 'Start'} ${type.name.toLowerCase()}`);
    button.type = 'button';
    button.addEventListener('click', () => {
      game.start(selected, type);
      play();
    });
    return button;
  }

  function describeSelected() {
    const missing = starsMissing(selected, progress);
    const stars = starsAt(selected).map((star) => {
      const earned = isEarned(selected, star);
      const mark = make('span', 'map-stars', earned ? '★' : '☆');
      mark.role = 'img';
      mark.ariaLabel = earned ? 'Earned' : 'Not earned yet';
      return make('li', '', mark, make('b', '', star.name), star.about);
    });
    return [
      make('h2', '', selected.name),
      make('p', '', selected.about),
      make('ul', '', ...stars),
      missing
        ? make('p', 'map-missing', `Earn ${count(missing, 'more star')} to open this place.`)
        : make('div', 'map-jobs', ...game.jobsAt(selected).map(jobButton)),
    ];
  }

  const roads = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  roads.setAttribute('viewBox', `0 0 ${COLUMNS} ${rows}`);
  roads.setAttribute('preserveAspectRatio', 'none');
  roads.append(...stops.map(({ road }) => road));
  const city = make('div', 'map-city', roads, ...stops.map(({ button }) => button));
  city.style.setProperty('--columns', COLUMNS);
  city.style.setProperty('--rows', rows);
  city.style.setProperty('--street', STREET);
  const total = make('p', 'map-total');
  const details = make('div', 'map-details');

  function update() {
    const most = places.reduce((sum, place) => sum + starsAt(place).length, 0);
    total.textContent = `★ ${progress.totalStars} of ${count(most, 'star')}`;
    for (const stop of stops) stop.update();
    details.replaceChildren(...describeSelected());
  }

  return {
    label: 'City map',
    element: make('section', 'map', total, city, details),
    refresh() {
      selected = game.job.place;
      update();
    },
  };
}
