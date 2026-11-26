
import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {

  protected readonly title = signal('Samudra Safety Solutions');

  protected mobileMenuOpen = signal(false);

  protected currentYear = new Date().getFullYear();

  protected products = [
    {
      name: 'Launching Appliances',
      image: 'https://images.unsplash.com/photo-1569263979104-865ab7cd8d13?auto=format&fit=crop&w=900&q=80',
      description: 'Marine launching arrangements designed for the deployment and recovery of lifeboats and rescue boats.',
      items: ['Single Arm Davit', 'Platform Gravity Luffing', 'A-Frame']
    },
    {
      name: 'Lifeboats',
      image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=900&q=80',
      description: 'Emergency evacuation and survival craft options for different vessel types and operational requirements.',
      items: ['Cargo Type Lifeboat', 'Tanker Type Lifeboat']
    },
    {
      name: 'Rescue Boats',
      image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
      description: 'Rescue craft configurations for emergency response and man-overboard recovery operations.',
      items: [
        'Rigid Rescue Boat – Inboard Engine',
        'Rigid Rescue Boat – Outboard Engine',
        'Inflatable Rescue Boat',
        'Fast Rescue Boat'
      ]
    },
    {
      name: 'Liferafts',
      image: 'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=900&q=80',
      description: 'Marine survival equipment for vessel evacuation, with launching options suited to vessel arrangements.',
      items: ['Throw-Overboard Type', 'Davit-Launched Type']
    },
    {
      name: 'Fire Extinguishers',
      image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=900&q=80',
      description: 'Portable firefighting equipment options for suitable marine and industrial applications.',
      items: ['DCP Fire Extinguishers', 'CO2 Fire Extinguishers']
    },
    {
      name: 'Fire-Fighting Foam',
      image: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=900&q=80',
      description: 'PFOS-free firefighting foam options for compatible marine fire protection applications. Verify system compatibility and approvals before selection.',
      items: ['PFOS-Free Fire-Fighting Foam']
    },
    {
      name: 'Breathing & Escape Equipment',
      image: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=900&q=80',
      description: 'Equipment supporting crew protection and emergency escape readiness onboard vessels.',
      items: ['SCBA Sets', 'EEBD Sets', 'Immersion Suits']
    },
    {
      name: 'Personal Safety Equipment',
      image: 'https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=900&q=80',
      description: 'Essential personal safety and rescue products for vessel crew and marine operations.',
      items: ['Lifebuoys', 'Life Jackets', 'Life Jacket Lights', 'Pyrotechnics']
    },
    {
      name: 'Ladders & Gangways',
      image: 'https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?auto=format&fit=crop&w=900&q=80',
      description: 'Marine access equipment to support safe boarding, movement and access arrangements.',
      items: ['Marine Ladders', 'Gangways']
    }
  ];

  protected services = [
    {
      icon: '⚙',
      name: 'LSA & FFA Inspection',
      description: 'Inspection and functional testing support for applicable life-saving and firefighting equipment, subject to approved service scope.'
    },
    {
      icon: '🛠',
      name: 'Marine Equipment Maintenance',
      description: 'Maintenance assistance and technical support for marine safety equipment and onboard systems.'
    },
    {
      icon: '◎',
      name: 'Marine Instrument Calibration',
      description: 'Calibration support for pressure, temperature and other marine instrumentation, according to service capability.'
    },
    {
      icon: '◉',
      name: 'Gas Detector Calibration',
      description: 'Calibration and testing support for portable and fixed gas detection equipment.'
    },
    {
      icon: '🔧',
      name: 'Repair & Troubleshooting',
      description: 'Technical assistance to identify equipment issues and support repair and troubleshooting requirements.'
    },
    {
      icon: '⚓',
      name: 'Onboard Technical Support',
      description: 'Marine technical support for vessel operators and industrial customers, based on agreed scope and availability.'
    }
  ];

  toggleMenu() {
    this.mobileMenuOpen.update(value => !value);
  }

  closeMenu() {
    this.mobileMenuOpen.set(false);
  }
}
