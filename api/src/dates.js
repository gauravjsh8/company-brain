function todayHelsinki() {
  return new Date().toLocaleDateString("sv-SE", {
    timeZone: "Europe/Helsinki",
  });
}

function dateFromQuery(req) {
  const d = req.query.date;
  return /^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d : todayHelsinki();
}

function agreementStatus(agreement, date) {
  if (date < agreement.valid_from) return "upcoming";
  if (date > agreement.valid_until) return "expired";
  return "current";
}

module.exports = { todayHelsinki, dateFromQuery, agreementStatus };
