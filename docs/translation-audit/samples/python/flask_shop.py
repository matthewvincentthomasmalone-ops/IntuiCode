import logging
import os
import sqlite3

from flask import Flask, abort, g, jsonify, redirect, render_template, request, url_for

app = Flask(__name__)
app.config["DATABASE"] = os.environ.get("DATABASE", "shop.db")
logging.basicConfig(level=logging.INFO)
log = logging.getLogger(__name__)


def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(app.config["DATABASE"])
        g.db.row_factory = sqlite3.Row
    return g.db


@app.teardown_appcontext
def close_db(error=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


@app.route("/")
def index():
    products = get_db().execute("SELECT * FROM products ORDER BY name").fetchall()
    return render_template("index.html", products=products)


@app.route("/products/<int:product_id>", methods=["GET", "DELETE"])
def product(product_id):
    db = get_db()
    row = db.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    if row is None:
        abort(404)
    if request.method == "DELETE":
        db.execute("DELETE FROM products WHERE id = ?", (product_id,))
        db.commit()
        log.info("Deleted product %s", product_id)
        return "", 204
    return jsonify(dict(row))


@app.post("/cart")
def add_to_cart():
    data = request.get_json(silent=True) or {}
    try:
        quantity = int(data["quantity"])
    except (KeyError, ValueError) as err:
        return jsonify(error=str(err)), 400
    finally:
        log.debug("cart request handled")
    if not 1 <= quantity <= 10:
        return jsonify(error="Quantity must be 1 to 10"), 422
    return redirect(url_for("index"))


@app.errorhandler(404)
def not_found(error):
    return jsonify(error="Not found"), 404


if __name__ == "__main__":
    app.run(debug=True, port=int(os.getenv("PORT", 5000)))
