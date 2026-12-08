class Galat extends Error {
  constructor(status, pesan) {
    super(pesan);
    this.status = status;
  }
}
module.exports = { Galat };
