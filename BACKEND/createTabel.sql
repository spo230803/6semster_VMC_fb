CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  img TEXT,           	    -- URL o percorso dell'immagine
  email TEXT NOT NULL,		--Email usato per l'accesso
  password TEXT NOT NULL	-- hash della password (non salvare password in chiaro)
);

CREATE TABLE post (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_user INTEGER NOT NULL,
  text TEXT NOT NULL,
  created_at DATETIME DEFAULT (datetime('now')),
  FOREIGN KEY (fk_user) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE commeti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_user INTEGER NOT NULL,
  fk_post INTEGER NOT NULL,
  text TEXT NOT NULL,
  created_at DATETIME DEFAULT (datetime('now')),
  FOREIGN KEY (fk_user) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (fk_post) REFERENCES post(id) ON DELETE CASCADE
);

INSERT INTO users VALUES(
	NULL,
	"Sefy",
	"Sefy.jpg",
	"a",
	"a"
);


INSERT INTO users VALUES(
	NULL,
	"TestUser 1",
	"profile_1.jpg",
	"b",
	"b"
)	

INSERT INTO users VALUES(
	NULL,
	"User 2",
	NULL,
	"c",
	"c"
)	