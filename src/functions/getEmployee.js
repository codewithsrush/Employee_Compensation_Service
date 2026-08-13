const { app } = require("@azure/functions");
const { sql, getPool } = require("../db/db");

app.http("GetEmployee", {
    methods: ["GET"],
    authLevel: "anonymous",
    route: "employees/{id}",
    handler: async (request, context) => {
        try {
            const id = parseInt(request.params.id);

            if (isNaN(id)) {
                return {
                    status: 400,
                    jsonBody: { error: "Invalid employee ID" }
                };
            }

            const pool = await getPool();

            const result = await pool.request()
                .input("id", sql.Int, id)
                .query(`
                    SELECT
                        e.EmployeeID,
                        e.FirstName,
                        e.LastName,
                        e.DepartmentID,
                        d.DepartmentName,
                        d.Location,
                        e.Salary,
                        e.Bonus,
                        e.HireDate
                    FROM Employee e
                    INNER JOIN Department d
                        ON e.DepartmentID = d.DepartmentID
                    WHERE e.EmployeeID = @id
                `);

            if (result.recordset.length === 0) {
                return {
                    status: 404,
                    jsonBody: { error: "Employee not found" }
                };
            }

            return {
                status: 200,
                jsonBody: result.recordset[0]
            };
        } catch (error) {
            context.error("GetEmployee error:", error);

            return {
                status: 500,
                jsonBody: {
                    error: "Failed to retrieve employee"
                }
            };
        }
    }
});