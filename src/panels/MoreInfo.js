import React from "react";
import adjacencyData from "../data/adjacencyData.json";
import tileData, { WORMHOLE_SYMBOLS } from "../data/tileData";
import factionData from "../data/factionData";

import influence from "./icons/influence.png";
import planet from "./icons/planet.png";
import resource from "./icons/resource.png";
import specialtyBiotic from "./icons/specialty-biotic.png";
import specialtyWarfare from "./icons/specialty-warfare.png";
import specialtyPropulsion from "./icons/specialty-propulsion.png";
import specialtyCybernetic from "./icons/specialty-cybernetic.png";
import specialtySpaceStation from "./icons/specialty-space-station.png";
import specialtyLegendary from "./icons/specialty-legendary.png";
import traitCultural from "./icons/trait-cultural.png";
import traitHazardous from "./icons/trait-hazardous.png";
import traitIndustrial from "./icons/trait-industrial.png";

// Optimal values can land on a half when a planet's resources and influence
// are tied, so only show a decimal when there actually is one.
function formatOptimal(value) {
  return Number.isInteger(value) ? value.toString() : value.toFixed(1);
}

class MoreInfo extends React.Component {
  constructor(props) {
    super(props);

    this.getAdjacent = this.getAdjacent.bind(this);
  }

  getAdjacent(tileNumber) {
    // TODO rewrite this to calculate adjacencies, not reference them from a data file
    let originalAdjacencies = [...adjacencyData[tileNumber]];
    let adjacencies = [...adjacencyData[tileNumber]];
    // adjacencies.push(tileNumber);  // Add back in if we want to add the home system to these calcs

    let planets = 0;
    let resources = 0;
    let influence = 0;
    let optimalResources = 0;
    let optimalInfluence = 0;
    let wormholes = [];
    let specialties = {
      biotic: 0,
      warfare: 0,
      propulsion: 0,
      cybernetic: 0,
      "space-station": 0,
      legendary: 0,
    };
    let traits = {
      cultural: 0,
      industrial: 0,
      hazardous: 0,
    };

    while (adjacencies.length > 0) {
      let adjacentTileNumber = adjacencies.splice(0, 1)[0];
      let adjacentTile = this.props.tiles[adjacentTileNumber];
      if (
        tileData.hyperlanes.indexOf(this.props.getTileNumber(adjacentTile)) >= 0
      ) {
        // This is a hyperlane, so add the tiles that are linked
        let hyperlaneAdjacencies = [...adjacencyData[adjacentTileNumber]];
        let tilePositionRelatedToHyperlane = hyperlaneAdjacencies.indexOf(
          Number(tileNumber),
        ); // In the future this code can be adapted, with this tile number being the source tile
        let hyperlaneLinks =
          tileData.all[this.props.getTileNumber(adjacentTile)]["hyperlanes"];
        let currentRotation = Number(adjacentTile.split("-")[1]);

        for (let hyperlane of hyperlaneLinks) {
          let hyperlaneStart = (hyperlane[0] + currentRotation) % 6;
          let hyperlaneEnd = (hyperlane[1] + currentRotation) % 6;
          let hyperlaneStartTilenumber = hyperlaneAdjacencies[hyperlaneStart];
          let hyperlaneEndTilenumber = hyperlaneAdjacencies[hyperlaneEnd];

          if (
            hyperlaneStart === tilePositionRelatedToHyperlane &&
            originalAdjacencies.indexOf(hyperlaneEndTilenumber) < 0
          ) {
            // Add the tile on the other end of this hyperlane to be added to the total
            adjacencies.push(hyperlaneEndTilenumber);
          } else if (
            hyperlaneEnd === tilePositionRelatedToHyperlane &&
            originalAdjacencies.indexOf(hyperlaneStartTilenumber) < 0
          ) {
            // Add the tile on the other end of this hyperlane to be added to the total
            adjacencies.push(hyperlaneStartTilenumber);
          }
        }
      }
      if (adjacentTile in tileData.all) {
        for (let planetIndex in tileData.all[adjacentTile].planets) {
          let planet = tileData.all[adjacentTile].planets[planetIndex];
          // console.log(planet)
          planets += 1;
          resources += planet.resources;
          influence += planet.influence;
          // Optimal values, as used by Milty Draft: a planet only contributes
          // whichever of its values is higher, splitting evenly on a tie.
          if (planet.resources > planet.influence) {
            optimalResources += planet.resources;
          } else if (planet.influence > planet.resources) {
            optimalInfluence += planet.influence;
          } else {
            optimalResources += planet.resources / 2;
            optimalInfluence += planet.influence / 2;
          }
          let planetSpecialties = [].concat(planet.specialty);
          for (let specialty of planetSpecialties) {
            if (specialty in specialties) {
              specialties[specialty] += 1;
            }
          }
          for (let trait of [].concat(planet.trait)) {
            if (trait in traits) {
              traits[trait] += 1;
            }
          }
        }
        for (let wormholeIndex in tileData.all[adjacentTile].wormhole) {
          if (
            !(tileData.all[adjacentTile].wormhole[wormholeIndex] in wormholes)
          ) {
            wormholes.push(tileData.all[adjacentTile].wormhole[wormholeIndex]);
          }
        }
      }
    }
    return {
      planets: planets,
      resources: resources,
      influence: influence,
      optimalResources: optimalResources,
      optimalInfluence: optimalInfluence,
      specialties: specialties,
      traits: traits,
      wormholes: wormholes,
    };
  }

  render() {
    let moreInfoByPlayer = [];

    for (let tileNumber in this.props.tiles) {
      if (
        (this.props.tiles[tileNumber] >= 0 &&
          this.props.tiles[tileNumber] < 18) ||
        (this.props.tiles[tileNumber] >= 51 &&
          this.props.tiles[tileNumber] < 59)
      ) {
        // This is a homeworld, so gather its info
        let adjacentInfo = this.getAdjacent(tileNumber);
        let playerName = this.props.currentPlayerNames[moreInfoByPlayer.length];
        if (playerName === "") {
          playerName = "P" + (moreInfoByPlayer.length + 1);
        }
        moreInfoByPlayer.push(
          <tr key={"more-info-" + playerName}>
            <th scope="row">{playerName}</th>
            <td>
              {Number(this.props.tiles[tileNumber]) === this.props.keleresHome
                ? "The Council Keleres"
                : factionData.homeSystemToFactionMap[
                    this.props.tiles[tileNumber]
                  ]}
              <br />
              Home Tile: {this.props.tiles[tileNumber]}
            </td>
            <td>{adjacentInfo.resources}</td>
            <td>{adjacentInfo.influence}</td>
            <td
              title={
                "Optimal total: " +
                formatOptimal(
                  adjacentInfo.optimalResources + adjacentInfo.optimalInfluence,
                )
              }
            >
              {formatOptimal(adjacentInfo.optimalResources)}/
              {formatOptimal(adjacentInfo.optimalInfluence)}
            </td>
            <td>
              <span className={"d-flex"}>
                {[...Array(adjacentInfo.traits.cultural)].map((e, i) => (
                  <img
                    key={playerName + "-cultural-" + i}
                    className={"icon"}
                    src={traitCultural}
                    alt={"C"}
                  />
                ))}
                {[...Array(adjacentInfo.traits.hazardous)].map((e, i) => (
                  <img
                    key={playerName + "-hazardous-" + i}
                    className={"icon"}
                    src={traitHazardous}
                    alt={"H"}
                  />
                ))}
                {[...Array(adjacentInfo.traits.industrial)].map((e, i) => (
                  <img
                    key={playerName + "-industrial-" + i}
                    className={"icon"}
                    src={traitIndustrial}
                    alt={"I"}
                  />
                ))}
                {[...Array(adjacentInfo.wormholes)].map((e, i) => (
                  <p className="icon" key={`${playerName}-wormhole-${i}`}>
                    {WORMHOLE_SYMBOLS[e]}
                  </p>
                ))}
              </span>
            </td>
            <td>
              <span className={"d-flex"}>
                {[...Array(adjacentInfo.specialties.biotic)].map((e, i) => (
                  <img
                    key={playerName + "-biotic-" + i}
                    className={"icon"}
                    src={specialtyBiotic}
                    alt={"B"}
                  />
                ))}
                {[...Array(adjacentInfo.specialties.warfare)].map((e, i) => (
                  <img
                    key={playerName + "-warfare-" + i}
                    className={"icon"}
                    src={specialtyWarfare}
                    alt={"W"}
                  />
                ))}
                {[...Array(adjacentInfo.specialties.propulsion)].map((e, i) => (
                  <img
                    key={playerName + "-propulsion-" + i}
                    className={"icon"}
                    src={specialtyPropulsion}
                    alt={"P"}
                  />
                ))}
                {[...Array(adjacentInfo.specialties.cybernetic)].map((e, i) => (
                  <img
                    key={playerName + "-cybernetic-" + i}
                    className={"icon"}
                    src={specialtyCybernetic}
                    alt={"C"}
                  />
                ))}
                {[...Array(adjacentInfo.specialties["space-station"])].map(
                  (e, i) => (
                    <img
                      key={playerName + "-space-station-" + i}
                      className={"icon"}
                      src={specialtySpaceStation}
                      alt={"S"}
                    />
                  ),
                )}
                {[...Array(adjacentInfo.specialties.legendary)].map((e, i) => (
                  <img
                    key={playerName + "-legendary-" + i}
                    className={"icon"}
                    src={specialtyLegendary}
                    alt={"L"}
                  />
                ))}
              </span>
            </td>
          </tr>,
        );
      }
    }
    return (
      <div
        id="moreInfoContainer"
        className={this.props.visible ? "" : "d-none"}
      >
        <div className="title">
          <h4 id="infoTitle" className="text-center">
            Assets Adjacent to Home System
          </h4>
        </div>
        <div id="moreInfo" className="">
          <table className="table">
            <thead>
              <tr>
                <th scope="col"></th>
                <th scope="col">Faction</th>
                <th scope="col">
                  <img className={"icon"} src={resource} alt={"Res."} />
                </th>
                <th scope="col">
                  <img className={"icon"} src={influence} alt={"Inf."} />
                </th>
                <th scope="col" title="Optimal resources / influence">
                  <span className={"d-flex"}>
                    <span>Opt.</span>
                    <img className={"icon"} src={resource} alt={"Opt. Res."} />
                    <span>/</span>
                    <img className={"icon"} src={influence} alt={"Opt. Inf."} />
                  </span>
                </th>
                <th scope="col">
                  <img className={"icon"} src={planet} alt={"Planets"} />
                </th>
                <th scope="col">
                  <img className={"icon"} src={specialtyWarfare} alt={"Tech"} />
                </th>
              </tr>
            </thead>
            <tbody>{moreInfoByPlayer}</tbody>
          </table>
        </div>
      </div>
    );
  }
}
export default MoreInfo;
