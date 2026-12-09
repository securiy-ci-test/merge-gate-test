# R2 E2E O2-1: static scan fixture; never init, plan or apply.
resource "aws_security_group_rule" "e2e_synthetic" {
  type              = "ingress"
  from_port         = 22
  to_port           = 22
  protocol          = "tcp"
  cidr_blocks       = ["0.0.0.0/0"]
  security_group_id = "<SYNTHETIC_GROUP_ID>"
}
