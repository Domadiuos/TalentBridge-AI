using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TalentBridge.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddTaskEvidenceLink : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "PlanTaskId",
                table: "StudentEvidence",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_StudentEvidence_PlanTaskId",
                table: "StudentEvidence",
                column: "PlanTaskId");

            migrationBuilder.AddForeignKey(
                name: "FK_StudentEvidence_PlanTasks_PlanTaskId",
                table: "StudentEvidence",
                column: "PlanTaskId",
                principalTable: "PlanTasks",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_StudentEvidence_PlanTasks_PlanTaskId",
                table: "StudentEvidence");

            migrationBuilder.DropIndex(
                name: "IX_StudentEvidence_PlanTaskId",
                table: "StudentEvidence");

            migrationBuilder.DropColumn(
                name: "PlanTaskId",
                table: "StudentEvidence");
        }
    }
}
