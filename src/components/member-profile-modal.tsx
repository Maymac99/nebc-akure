import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Phone, Mail, Calendar, Heart, MapPin, Briefcase, Users, Tag, FileText, Edit2, X } from "lucide-react";
import { Link } from "@tanstack/react-router";

type Member = {
  id: string;
  full_name: string;
  first_name: string;
  gender: "male" | "female" | "unspecified";
  phone?: string | null;
  email?: string | null;
  date_of_birth?: string | null;
  wedding_anniversary?: string | null;
  address?: string | null;
  notes?: string | null;
  tags?: string[];
  unit?: string | null;
  workplace?: string | null;
  marital_status?: string | null;
  department?: string | null;
  membership_class?: string | null;
};

interface MemberProfileModalProps {
  member: Member | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (member: Member) => void;
}

export function MemberProfileModal({ member, isOpen, onClose, onEdit }: MemberProfileModalProps) {
  if (!member) return null;

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return null;
    const [, m, d] = dateStr.split("-");
    return new Date(2000, Number(m) - 1, Number(d)).toLocaleDateString(undefined, { 
      month: "long", 
      day: "numeric" 
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between w-full">
            <DialogTitle className="text-2xl">{member.full_name}</DialogTitle>
            <div className="flex gap-2">
              <Link to={`/members/${member.id}`}>
                <Button size="icon" variant="outline" onClick={onClose}>
                  <Edit2 className="w-4 h-4" />
                </Button>
              </Link>
              <Button size="icon" variant="ghost" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Contact Information */}
          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Phone className="w-5 h-5 text-primary" />
              Contact Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {member.phone && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-medium mb-1">Phone</p>
                  <a href={`tel:${member.phone}`} className="text-primary hover:underline font-medium">
                    {member.phone}
                  </a>
                </div>
              )}
              {member.email && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-medium mb-1">Email</p>
                  <a href={`mailto:${member.email}`} className="text-primary hover:underline font-medium">
                    {member.email}
                  </a>
                </div>
              )}
              {member.address && (
                <div className="md:col-span-2">
                  <p className="text-xs text-muted-foreground uppercase font-medium mb-1">Address</p>
                  <p className="text-sm">{member.address}</p>
                </div>
              )}
            </div>
          </Card>

          {/* Personal Information */}
          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Personal Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-medium mb-1">First Name</p>
                <p className="text-sm font-medium">{member.first_name}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-medium mb-1">Gender</p>
                <p className="text-sm font-medium capitalize">{member.gender}</p>
              </div>
              {member.marital_status && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-medium mb-1">Marital Status</p>
                  <p className="text-sm font-medium capitalize">{member.marital_status}</p>
                </div>
              )}
              {member.date_of_birth && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-medium mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Birthday
                  </p>
                  <p className="text-sm font-medium">{formatDate(member.date_of_birth)}</p>
                </div>
              )}
              {member.wedding_anniversary && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-medium mb-1 flex items-center gap-1">
                    <Heart className="w-3 h-3" /> Anniversary
                  </p>
                  <p className="text-sm font-medium">{formatDate(member.wedding_anniversary)}</p>
                </div>
              )}
            </div>
          </Card>

          {/* Church Information */}
          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Church Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {member.department && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-medium mb-1">Department</p>
                  <p className="text-sm font-medium">{member.department}</p>
                </div>
              )}
              {member.unit && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-medium mb-1">Unit</p>
                  <p className="text-sm font-medium">{member.unit}</p>
                </div>
              )}
              {member.membership_class && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-medium mb-1">Membership Class</p>
                  <p className="text-sm font-medium">{member.membership_class}</p>
                </div>
              )}
              {member.workplace && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-medium mb-1 flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Workplace
                  </p>
                  <p className="text-sm font-medium">{member.workplace}</p>
                </div>
              )}
            </div>
          </Card>

          {/* Tags */}
          {member.tags && member.tags.length > 0 && (
            <Card className="p-6">
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Tag className="w-5 h-5 text-primary" />
                Tags
              </h3>
              <div className="flex flex-wrap gap-2">
                {member.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-sm">
                    {tag}
                  </Badge>
                ))}
              </div>
            </Card>
          )}

          {/* Notes */}
          {member.notes && (
            <Card className="p-6">
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                Notes
              </h3>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{member.notes}</p>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
