import Konva from "konva";
import { createMachine, interpret } from "xstate";


const stage = new Konva.Stage({
    container: "container",
    width: 400,
    height: 400,
});

const layer = new Konva.Layer();
stage.add(layer);

const MAX_POINTS = 10;
let polyline // La polyline en cours de construction;

const polylineMachine = createMachine(
    {
        /** @xstate-layout N4IgpgJg5mDOIC5QAcD2AbAngGQJYDswA6XCdMAYgFkB5AVQGUBRAYWwEkWBpAbQAYAuohSpYuAC65U+YSAAeiAEx8ArEQBsARgAcAThWKA7IfW7Fi3QBoQmRIYDMRbc-sAWddpMntrlQF8-azQsPEIiCAAnAEMAdwIoanpmWgA1Jn4hJBA0MUlpWQUETXs+IhVNXV13Ct11e3sVbWtbBHtTImNNOodtFVVdQwCgjBwCYkjY+MTGVg5uDNkciSkZLMK3NVV6+r1DC3sfZsQu1w6+RW16zWKbzSHskdDx6Lj8BIAhKIBjAGtYZG+YAWWSWeVWoHWKnUTkU5WMrkU6gclUMR1a9l0RC6uj4Dguilc+n8gQeITG4ReUyY+HEYAiwJEuRWBWOmkMRD4fFcfAqPL4dXcrjRJzOF1cmhUA3KGPuwVGYQmrwSTFgXyiyCBgkWomW+TWiARGnUHj4UqMrj2mjRsO0HMa3MMKnc9k0vgCJPwqAgcG1ZMI2qZeohiAAtJciK5XM4TFUqipDFabKHihpruoLQ143tJbLHuTSOQA7rwfJQw0I1HPKZCb4E8LPBpDFVcao9KYobm-c9Jm8i2CWQhzGoKi7jcpPLpNATrdpNBy3AMSrjjOdiQEgA */
        id: "polyLine",
        initial: "idle",
        states: {
            idle: {
                on: {
                    MOUSECLICK: {
                        target: "drawing",
                        actions: ["createLine"]
                    }
                }
            },
            drawing: {
                on: {
                    MOUSEMOVE: {
                        actions: ["setLastPoint"]
                    },
                    MOUSECLICK: {
                        target: "drawing",
                        actions: ["addPoint"],
                        cond: "pasPlein"
                    },
                    Backspace: {
                        target: "drawing",
                        actions: ["removeLastPoint"],
                        cond: "plusDeDeuxPoints"
                    },
                    Enter: {
                        target: "idle",
                        actions: ["saveLine"]
                    },
                    Escape: {
                        target: "idle",
                        actions: ["abandon"]
                    }
                }
            }
        }
    },
    // Quelques actions et guardes que vous pouvez utiliser dans votre machine
    {
        actions: {
            // Créer une nouvelle polyline
            createLine: (context, event) => {
                const pos = stage.getPointerPosition();
                polyline = new Konva.Line({
                    points: [pos.x, pos.y, pos.x, pos.y],
                    stroke: "red",
                    strokeWidth: 2,
                });
                layer.add(polyline);
            },
            // Mettre à jour le dernier point (provisoire) de la polyline
            setLastPoint: (context, event) => {
                const pos = stage.getPointerPosition();
                const currentPoints = polyline.points(); // Get the current points of the line
                const size = currentPoints.length;

                const newPoints = currentPoints.slice(0, size - 2); // Remove the last point
                polyline.points(newPoints.concat([pos.x, pos.y]));
                layer.batchDraw();
            },
            // Enregistrer la polyline
            saveLine: (context, event) => {
                const currentPoints = polyline.points(); // Get the current points of the line
                const size = currentPoints.length;
                // Le dernier point(provisoire) ne fait pas partie de la polyline
                const newPoints = currentPoints.slice(0, size - 2);
                polyline.points(newPoints);
                layer.batchDraw();
            },
            // Ajouter un point à la polyline
            addPoint: (context, event) => {
                const pos = stage.getPointerPosition();
                const currentPoints = polyline.points(); // Get the current points of the line
                const newPoints = [...currentPoints, pos.x, pos.y]; // Add the new point to the array
                polyline.points(newPoints); // Set the updated points to the line
                layer.batchDraw(); // Redraw the layer to reflect the changes
            },
            // Abandonner le tracé de la polyline
            abandon: (context, event) => {
                // Supprimer la variable polyline :
                polyline.destroy(); // Supprime la polyline du layer
                polyline = null; // Reset la variable
                layer.batchDraw(); // Redessine le layer
            },
            // Supprimer le dernier point de la polyline
            removeLastPoint: (context, event) => {
                const currentPoints = polyline.points(); // Get the current points of the line
                const size = currentPoints.length;
                const provisoire = currentPoints.slice(size - 2, size); // Le point provisoire
                const oldPoints = currentPoints.slice(0, size - 4); // On enlève le dernier point enregistré
                polyline.points(oldPoints.concat(provisoire)); // Set the updated points to the line
                layer.batchDraw(); // Redraw the layer to reflect the changes
            },
        },
        guards: {
            // On peut encore ajouter un point
            pasPlein: (context, event) => {
                // Retourner vrai si la polyline a moins de 10 points
                // attention : dans le tableau de points, chaque point est représenté par 2 valeurs (coordonnées x et y)
                // Le dernier point est provisoire donc on le soustrait
                return polyline.points().length < (MAX_POINTS * 2 + 2); // +2 pour le point provisoire
            },
            // On peut enlever un point
            plusDeDeuxPoints: (context, event) => {
                // Deux coordonnées pour chaque point, plus le point provisoire
                return polyline.points().length > 6;
            },
        },
    }
);

// On démarre la machine
const polylineService = interpret(polylineMachine)
    .onTransition((state) => {
        console.log("Current state:", state.value);
    })
    .start();
// On envoie les événements à la machine
stage.on("click", () => {
    polylineService.send("MOUSECLICK");
});

stage.on("mousemove", () => {
    polylineService.send("MOUSEMOVE");
});

// Envoi des touches clavier à la machine
window.addEventListener("keydown", (event) => {
    console.log("Key pressed:", event.key);
    // Enverra "a", "b", "c", "Escape", "Backspace", "Enter"... à la machine
    polylineService.send(event.key);
});
