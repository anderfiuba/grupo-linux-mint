
import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
    host: "localhost",
    port: 5432,
    user: "turnolab",
    password: "turnolab123",
    database: "turnolab"
});

export default pool;
